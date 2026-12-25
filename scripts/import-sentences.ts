// Checks a hand-written unit file content/sentences/<unitId>.json and, if every
// lesson passes, writes data/sentences/<lessonId>.json for each lesson.
// Errors must be fixed; warnings are worth a look but don't block.
//
//   npm run import-sentences -- a2-1 [a2-2 ...]      (or --all)
//
// Unit file format:
// {
//   "unitId": "a2-1",
//   "lessons": {
//     "a2-1-1": [
//       { "sk": "...", "ru": "...",
//         "skAlternatives": ["..."], "ruAlternatives": ["..."],   // optional
//         "targetWords": ["slovo z lekcie"],                       // optional
//         "gap": { "form": "...", "baseForm": "...", "otherForms": ["..."], "noteRu": "..." }  // optional
//       }
//     ]
//   }
// }
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { type LevelId, Sentence } from '@sk/shared';
import { fold, laterWordHits, lessonContext, loadCurriculum, tokens } from './lib/lessons';

export const AUTHOR = 'claude-opus-5-5 (hand-written in Claude Code)';
const MIN_SENTENCES = 14;
const MIN_GAPS = 6;
const LENGTH: Record<LevelId, [number, number]> = { a1: [2, 10], a2: [3, 12], b1: [3, 14], b2: [3, 16] };
const SLOVAK = /^[A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýžöÖ0-9 .,!?;:'"„“()\-–—]+$/;
const RUSSIAN = /^[А-Яа-яЁё0-9 .,!?;:'"„“«»()\-–—]+$/;

const RawSentence = z
  .object({
    sk: z.string().min(1),
    ru: z.string().min(1),
    skAlternatives: z.array(z.string()).default([]),
    ruAlternatives: z.array(z.string()).default([]),
    targetWords: z.array(z.string()).default([]),
    gap: z
      .object({
        form: z.string().min(1),
        baseForm: z.string().min(1),
        otherForms: z.array(z.string()).min(1),
        noteRu: z.string().min(1),
      })
      .optional(),
  })
  .strict();
const UnitFile = z.object({ unitId: z.string(), lessons: z.record(z.array(RawSentence)) }).strict();

const args = process.argv.slice(2);
const unitIds = args.includes('--all')
  ? readdirSync('content/sentences').filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''))
  : args;
if (unitIds.length === 0) {
  console.error('Usage: npm run import-sentences -- <unitId>... | --all');
  process.exit(1);
}

const curriculum = loadCurriculum();
let failed = false;

for (const unitId of unitIds) {
  const path = `content/sentences/${unitId}.json`;
  if (!existsSync(path)) {
    console.log(`${unitId}: ERROR no file ${path}`);
    failed = true;
    continue;
  }
  let file: z.infer<typeof UnitFile>;
  try {
    file = UnitFile.parse(JSON.parse(readFileSync(path, 'utf8')));
  } catch (err) {
    console.log(`${unitId}: ERROR bad file: ${err instanceof Error ? err.message.slice(0, 800) : err}`);
    failed = true;
    continue;
  }
  const unit = curriculum.levels.flatMap((l) => l.units).find((u) => u.id === unitId);
  if (!unit || file.unitId !== unitId) {
    console.log(`${unitId}: ERROR unitId does not match a unit`);
    failed = true;
    continue;
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const out = new Map<string, Sentence[]>();
  for (const l of unit.lessons) if (!file.lessons[l.id]) errors.push(`${l.id}: missing`);
  for (const id of Object.keys(file.lessons))
    if (!unit.lessons.some((l) => l.id === id)) errors.push(`${id}: not a lesson of this unit`);

  const seenInUnit = new Map<string, string>();
  for (const l of unit.lessons) {
    const raw = file.lessons[l.id];
    if (!raw) continue;
    const ctx = lessonContext(curriculum, l.id);
    const [min, max] = LENGTH[l.level];
    const lessonFolded = new Map(ctx.lessonWords.map((w) => [fold(w.sk), w.sk]));
    const allowed = [...ctx.lessonWords, ...ctx.knownWords];
    const sentences: Sentence[] = [];

    raw.forEach((s, i) => {
      const where = `${l.id} #${i + 1} "${s.sk}"`;
      const n = tokens(s.sk).length;
      if (!SLOVAK.test(s.sk)) errors.push(`${where}: characters outside the Slovak alphabet`);
      if (!RUSSIAN.test(s.ru)) errors.push(`${where}: ru has non-Russian characters: "${s.ru}"`);
      if (n < min || n > max) errors.push(`${where}: ${n} words (allowed ${min}–${max})`);
      const prev = seenInUnit.get(fold(s.sk));
      if (prev) errors.push(`${where}: same sentence as in ${prev}`);
      seenInUnit.set(fold(s.sk), l.id);
      for (const a of s.skAlternatives) if (!SLOVAK.test(a)) errors.push(`${where}: bad skAlternative "${a}"`);

      const targetWords: string[] = [];
      for (const t of s.targetWords) {
        const canon = lessonFolded.get(fold(t));
        if (canon) targetWords.push(canon);
        else errors.push(`${where}: targetWord "${t}" is not a word of this unit`);
      }
      if (l.kind === 'vocabulary' && targetWords.length === 0) errors.push(`${where}: vocabulary lesson sentence uses no unit word`);

      const later = laterWordHits(s.sk, ctx.laterWords, allowed);
      if (later.length) warnings.push(`${where}: looks like words from later lessons: ${later.join(', ')}`);

      if (s.gap) {
        const skTokens = s.sk.split(/\s+/).map((t) => t.replace(/[.,!?;:"„“()]+/g, ''));
        const count = skTokens.filter((t) => t === s.gap!.form).length;
        if (count !== 1) errors.push(`${where}: gap form "${s.gap.form}" appears ${count}× (must be exactly once, same case)`);
        for (const f of s.gap.otherForms)
          // Compared with accents: "deti" is a real wrong answer for "detí".
          if (f.trim().toLowerCase() === s.gap.form.toLowerCase()) errors.push(`${where}: otherForm "${f}" equals the gap form`);
      }

      sentences.push(
        Sentence.parse({
          id: `${l.id}:s${i + 1}`,
          sk: s.sk.trim(),
          ru: s.ru.trim(),
          skAlternatives: s.skAlternatives.map((a) => a.trim()).filter((a) => fold(a) !== fold(s.sk)),
          ruAlternatives: s.ruAlternatives.map((a) => a.trim()).filter((a) => fold(a) !== fold(s.ru)),
          targetWords: [...new Set(targetWords)],
          gap: s.gap,
        }),
      );
    });

    if (sentences.length < MIN_SENTENCES) errors.push(`${l.id}: ${sentences.length} sentences, need ${MIN_SENTENCES}+`);
    const gaps = sentences.filter((s) => s.gap).length;
    if (gaps < MIN_GAPS) errors.push(`${l.id}: ${gaps} gaps, need ${MIN_GAPS}+`);
    out.set(l.id, sentences);
  }

  for (const w of warnings) console.log(`  warning: ${w}`);
  if (errors.length) {
    for (const e of errors) console.log(`  ERROR: ${e}`);
    console.log(`${unitId}: ${errors.length} errors, nothing written`);
    failed = true;
    continue;
  }
  mkdirSync('data/sentences', { recursive: true });
  let total = 0;
  for (const [id, sentences] of out) {
    total += sentences.length;
    writeFileSync(
      `data/sentences/${id}.json`,
      JSON.stringify({ lessonId: id, model: AUTHOR, generatedAt: new Date().toISOString(), sentences }, null, 2) + '\n',
    );
  }
  console.log(`${unitId}: OK, ${out.size} lessons, ${total} sentences, ${warnings.length} warnings`);
}
if (failed) process.exit(1);
