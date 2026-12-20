// Phase 1 check: data/curriculum.json against the zod schema + a summary.
import { readFile } from 'node:fs/promises';
import { Curriculum } from '@sk/shared';

const result = Curriculum.safeParse(JSON.parse(await readFile('data/curriculum.json', 'utf-8')));
if (!result.success) {
  console.error('curriculum.json does not match the schema:');
  for (const issue of result.error.issues.slice(0, 20)) console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}
const c = result.data;
let problems = 0;

for (const level of c.levels) {
  const lessons = level.units.flatMap((u) => u.lessons);
  const words = lessons.flatMap((l) => l.vocabulary);
  const kinds: Record<string, number> = {};
  for (const l of lessons) kinds[l.kind] = (kinds[l.kind] ?? 0) + 1;
  const pos: Record<string, number> = {};
  for (const w of words) pos[w.pos] = (pos[w.pos] ?? 0) + 1;
  const withGender = words.filter((w) => w.gender).length;

  console.log(
    `${level.id.toUpperCase()}: ${level.units.length} units, ${lessons.length} lessons, ${words.length} words ` +
      `(${new Set(words.map((w) => w.sk)).size} unique, ${withGender} with gender)`,
  );
  console.log(`   lesson types: ${JSON.stringify(kinds)}`);
  console.log(`   parts of speech: ${JSON.stringify(pos)}`);

  for (const l of lessons) {
    if (l.kind === 'vocabulary' && l.vocabulary.length === 0) {
      console.log(`   ! ${l.id} "${l.title}": vocabulary lesson with no words`);
      problems++;
    }
  }
  for (const u of level.units) {
    if (!u.lessons.some((l) => l.kind === 'vocabulary') && !/произнош|výslovnos/i.test(u.title)) {
      console.log(`   ! ${u.id} "${u.title}": no vocabulary lesson`);
      problems++;
    }
  }
}
console.log(problems ? `\n${problems} warnings` : '\nNo warnings.');
