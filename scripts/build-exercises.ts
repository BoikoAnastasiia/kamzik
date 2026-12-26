// Builds one lesson's exercises by code, no AI and no network:
//   word exercises from the lesson's vocabulary,
//   sentence exercises from data/sentences/<lessonId>.json (written by scripts/sentences.ts).
// Same input always gives the same output (seeded shuffle).
//
//   npm run build-exercises -- a1-4-1
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { type Exercise, LessonExercises, Sentence, type VocabItem } from '@sk/shared';
import { allLessons, fold, lessonContext, loadCurriculum, rng, shuffle } from './lib/lessons';
import { loadTraps } from './lib/traps';
import { confusionsFor } from './lib/confusions';

const SentenceFile = z.object({
  lessonId: z.string(),
  model: z.string(),
  sentences: z.array(Sentence),
});

const lessonId = process.argv[2];
if (!lessonId) {
  console.error('Usage: npm run build-exercises -- <lessonId>   e.g. a1-4-1');
  process.exit(1);
}

const curriculum = loadCurriculum();
const ctx = lessonContext(curriculum, lessonId);
// The first lessons of A2 have no typing at all: every answer is tapped, and
// tiles and options include look-alikes with wrong accents (see content/traps.json).
const TAP_ONLY_LESSONS = 30;
const a2Index = allLessons(curriculum)
  .filter((l) => l.id.startsWith('a2-'))
  .findIndex((l) => l.id === lessonId);
// The hand-made sections (s1, s2, …) are tap-only as well.
const sectionIndex = allLessons(curriculum)
  .filter((l) => /^s\d+-/.test(l.id))
  .findIndex((l) => l.id === lessonId);
const tapOnly = (a2Index >= 0 && a2Index < TAP_ONLY_LESSONS) || sectionIndex >= 0;
// In the first A2 lessons a tile task has at most one vowel-length look-alike.
const EASY_LENGTH_LESSONS = 10;
const LENGTH: Record<string, string> = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ý: 'y', ĺ: 'l', ŕ: 'r', ô: 'o' };
const noLength = (w: string) => [...w.toLowerCase()].map((c) => LENGTH[c] ?? c).join('');
/** The look-alike differs only in vowel length (dĺžeň or ô), not in softness. */
const isLengthTrap = (right: string, wrong: string) => noLength(right) === noLength(wrong);
const traps = loadTraps();
const rand = rng(lessonId);
const sentencePath = `data/sentences/${lessonId}.json`;
const sentenceFile = existsSync(sentencePath)
  ? SentenceFile.parse(JSON.parse(readFileSync(sentencePath, 'utf8')))
  : null;
const sentences = sentenceFile?.sentences ?? [];

const id = (kind: string, n: number) => `${lessonId}:${kind}-${n}`;
const words = shuffle(ctx.lessonWords, rand);
const out: Exercise[] = [];

// ---- Word exercises (code only) ----

// match_pairs: two sets of 5 different words.
for (let i = 0; i < 2 && (i + 1) * 5 <= words.length; i++) {
  const set = words.slice(i * 5, i * 5 + 5);
  out.push({
    id: id('pairs', i + 1),
    type: 'match_pairs',
    words: set.map((w) => w.sk),
    pairs: set.map((w) => ({ sk: w.sk, ru: w.ru })),
  });
}

// multiple_choice: 2 × Slovak→Russian, 2 × Russian→Slovak, distractors from the same lesson.
function choices(target: VocabItem, key: 'sk' | 'ru'): string[] {
  const pool = ctx.lessonWords.filter((w) => w.sk !== target.sk && w[key] !== target[key]);
  // Prefer distractors of the same part of speech.
  const same = shuffle(pool.filter((w) => w.pos === target.pos), rand);
  const rest = shuffle(pool.filter((w) => w.pos !== target.pos), rand);
  // Two words can share a translation (ahoj, čau): show it once.
  const picked = [...new Set([...same, ...rest].map((w) => w[key]))].slice(0, 3);
  return shuffle([target[key], ...picked], rand);
}
const mcWords = (words.slice(10, 14).length === 4 ? words.slice(10, 14) : words.slice(0, 4)).slice(0, tapOnly ? 2 : 4);
mcWords.forEach((w, i) => {
  const fromSk = tapOnly || i < 2;
  out.push({
    id: id('mc', i + 1),
    type: 'multiple_choice',
    words: [w.sk],
    promptLang: fromSk ? 'sk' : 'ru',
    prompt: fromSk ? w.sk : w.ru,
    options: choices(w, fromSk ? 'ru' : 'sk'),
    answer: fromSk ? w.ru : w.sk,
  });
});

// spell_choice: the right spelling of a lesson word among look-alikes.
if (tapOnly) {
  const spellable = shuffle(
    ctx.lessonWords.filter((w) => traps.wrongFor(w.sk).length > 0),
    rand,
  ).slice(0, 2);
  spellable.forEach((w, i) => {
    const wrong = traps.wrongFor(w.sk).slice(0, 2);
    out.push({
      id: id('spell', i + 1),
      type: 'spell_choice',
      words: [w.sk],
      prompt: w.ru,
      options: shuffle([w.sk, ...wrong.map((t) => t.word)], rand),
      answer: w.sk,
      notes: Object.fromEntries(wrong.map((t) => [t.word.toLowerCase(), t.rule])),
    });
  });
}

// listen_type with one single word.
if (!tapOnly) {
const listenWord = words[14] ?? words[0];
out.push({
  id: id('listen', 1),
  type: 'listen_type',
  words: [listenWord.sk],
  sk: listenWord.sk,
  ru: listenWord.ru,
  acceptedAnswers: [listenWord.sk],
});
}

// ---- Sentence exercises (from the hand-written sentences) ----
const tile = (w: string) => w.replace(/[.,!?;:"„“«»…]+/g, '');
if (tapOnly) buildTapSentences();
// Numbers, men's numerals, plural adjectives: what Russian speakers mix up.
if (tapOnly) out.push(...confusionsFor(a2Index >= 0 ? a2Index : sectionIndex, lessonId, rand));
else {

const withGap = shuffle(sentences.filter((s) => s.gap), rand);
const gapSentences = withGap.slice(0, 3);
const rest = shuffle(
  sentences.filter((s) => !gapSentences.includes(s)),
  rand,
);
// Shortest sentences are easiest to hear, so use them for listening.
const byLength = [...rest].sort((a, b) => a.sk.split(' ').length - b.sk.split(' ').length);
const listenSentences = byLength.slice(0, 2);
const others = rest.filter((s) => !listenSentences.includes(s));
const skRu = others.slice(0, 3);
const ruSk = others.slice(3, 6);
const bank = others.slice(6, 9);

listenSentences.forEach((s, i) =>
  out.push({
    id: id('listen', i + 2),
    type: 'listen_type',
    words: s.targetWords,
    sk: s.sk,
    ru: s.ru,
    acceptedAnswers: [s.sk],
  }),
);

skRu.forEach((s, i) =>
  out.push({
    id: id('sk-ru', i + 1),
    type: 'translate_sk_ru',
    words: s.targetWords,
    prompt: s.sk,
    acceptedAnswers: [s.ru, ...s.ruAlternatives],
  }),
);

ruSk.forEach((s, i) =>
  out.push({
    id: id('ru-sk', i + 1),
    type: 'translate_ru_sk',
    words: s.targetWords,
    prompt: s.ru,
    acceptedAnswers: [s.sk, ...s.skAlternatives],
  }),
);

bank.forEach((s, i) => {
  const answer = s.sk.split(/\s+/).map(tile).filter(Boolean);
  const inAnswer = new Set(answer.map(fold));
  // Distractors: real forms of the same words first, then words from other sentences.
  const candidates = [
    ...(s.gap?.otherForms ?? []),
    ...shuffle(sentences.filter((o) => o !== s).flatMap((o) => o.sk.split(/\s+/).map(tile)), rand),
  ];
  const distractors: string[] = [];
  for (const c of candidates) {
    if (c && !inAnswer.has(fold(c)) && !distractors.some((d) => fold(d) === fold(c))) distractors.push(c);
    if (distractors.length === 3) break;
  }
  out.push({
    id: id('bank', i + 1),
    type: 'word_bank',
    mode: 'ru_sk',
    notes: {},
    words: s.targetWords,
    prompt: s.ru,
    answer,
    acceptedAnswers: [s.sk, ...s.skAlternatives],
    distractors,
  });
});

gapSentences.forEach((s, i) => {
  const g = s.gap!;
  const at = s.sk.indexOf(g.form);
  out.push({
    id: id('gap', i + 1),
    type: 'fill_gap',
    words: s.targetWords,
    before: s.sk.slice(0, at),
    after: s.sk.slice(at + g.form.length),
    hint: g.baseForm,
    ru: s.ru,
    acceptedAnswers: [g.form],
    wrongForms: g.otherForms,
    noteRu: g.noteRu,
  });
});

}

// ---- Order: warm-up word exercises first, then the rest mixed ----
const warmUp: Exercise[] = out.filter(
  (e) => e.type === 'match_pairs' || e.type === 'multiple_choice' || (e.type === 'spell_choice' && !e.title),
);
const main = shuffle(
  out.filter((e) => !warmUp.includes(e)),
  rand,
);
const exercises = [warmUp[0], ...shuffle(warmUp.slice(1), rand), ...main].filter(Boolean);

function buildTapSentences() {
  const gapSentences = shuffle(sentences.filter((s) => s.gap), rand).slice(0, 3);
  const rest = shuffle(sentences.filter((s) => !gapSentences.includes(s)), rand);
  const byLength = [...rest].sort((a, b) => a.sk.split(' ').length - b.sk.split(' ').length);
  const listen = byLength.slice(0, 2);
  const others = rest.filter((s) => !listen.includes(s));
  const skRu = others.slice(0, 2);
  const ruSk = others.slice(2, 8);

  const tilesOf = (text: string) => text.split(/\s+/).map(tile).filter(Boolean);
  const lower = (w: string) => w.toLowerCase();
  const sameCase = (model: string, w: string) =>
    model[0] === model[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w[0].toLowerCase() + w.slice(1);

  /** Slovak tiles: up to 2 accent look-alikes, a wrong real form, then words from other sentences. */
  function slovakTiles(s: Sentence) {
    const answer = tilesOf(s.sk);
    const taken = new Set(answer.map(lower));
    const distractors: string[] = [];
    const notes: Record<string, string> = {};
    const add = (w: string, note?: string) => {
      if (distractors.length >= 6 || taken.has(lower(w))) return false;
      taken.add(lower(w));
      distractors.push(w);
      if (note) notes[lower(w)] = note;
      return true;
    };
    // Accent look-alikes of two words of the sentence. In the first lessons at
    // most one of them is about vowel length (krásná, lektórka): those are the
    // hard ones. Softness look-alikes (ďeti, nedelu) are not limited.
    let lengthLeft = a2Index < EASY_LENGTH_LESSONS ? 1 : 2; // the sections (a2Index -1) count as easy
    let picked = 0;
    for (const w of shuffle(answer.filter((w) => traps.wrongFor(w).length), rand)) {
      if (picked >= 2) break;
      const options = shuffle(traps.wrongFor(w), rand).filter((t) => lengthLeft > 0 || !isLengthTrap(w, t.word));
      const t = options[0];
      if (!t || !add(sameCase(w, t.word), t.rule)) continue;
      picked++;
      if (isLengthTrap(w, t.word)) lengthLeft--;
    }
    // A real form that is wrong here (case ending, gender, person).
    if (s.gap && answer.includes(s.gap.form)) add(sameCase(s.gap.form, s.gap.otherForms[0]), s.gap.noteRu);
    for (const w of shuffle(answer, rand)) {
      const f = traps.formsFor(w)[0];
      if (f && add(sameCase(w, f.word), f.rule)) break;
    }
    // Fill up with words of other sentences, so there are about as many wrong tiles as right ones.
    const want = Math.min(6, Math.max(4, answer.length));
    for (const w of shuffle(sentences.filter((o) => o !== s).flatMap((o) => tilesOf(o.sk)), rand)) {
      if (distractors.length >= want) break;
      if (!answer.some((a) => fold(a) === fold(w))) add(asDistractor(w));
    }
    return { answer, distractors, notes };
  }

  const russianTiles = (text: string) => text.replace(/[—–]/g, ' ').split(/\s+/).map(tile).filter(Boolean);
  // Names stay capitalized; any other word taken from the start of another
  // sentence is lowercased, so a capital letter never gives the first word away.
  const names = new Set(
    ctx.lessonWords.flatMap((w) => [w.sk, w.ru]).filter((w) => /^\p{Lu}/u.test(w)).map((w) => fold(w).slice(0, 4)),
  );
  const asDistractor = (w: string) => (names.has(fold(w).slice(0, 4)) ? w : w[0].toLowerCase() + w.slice(1));

  ruSk.forEach((s, i) => {
    const t = slovakTiles(s);
    out.push({
      id: id('bank', i + 1), type: 'word_bank', mode: 'ru_sk', words: s.targetWords,
      prompt: s.ru, answer: t.answer, acceptedAnswers: [s.sk, ...s.skAlternatives],
      distractors: t.distractors, notes: t.notes,
    });
  });

  skRu.forEach((s, i) => {
    const answer = russianTiles(s.ru);
    const taken = new Set(answer.map(lower));
    const distractors: string[] = [];
    for (const w of shuffle(sentences.filter((o) => o !== s).flatMap((o) => russianTiles(o.ru).map(asDistractor)), rand)) {
      if (distractors.length >= Math.min(5, Math.max(3, answer.length))) break;
      if (!taken.has(lower(w))) {
        taken.add(lower(w));
        distractors.push(w);
      }
    }
    out.push({
      id: id('bank-ru', i + 1), type: 'word_bank', mode: 'sk_ru', words: s.targetWords,
      prompt: s.sk, answer, acceptedAnswers: [s.ru, ...s.ruAlternatives], distractors, notes: {},
    });
  });

  listen.forEach((s, i) => {
    const t = slovakTiles(s);
    out.push({
      id: id('listen', i + 1), type: 'word_bank', mode: 'listen', words: s.targetWords,
      prompt: s.sk, ru: s.ru, answer: t.answer, acceptedAnswers: [s.sk],
      distractors: t.distractors, notes: t.notes,
    });
  });

  gapSentences.forEach((s, i) => {
    const g = s.gap!;
    const at = s.sk.indexOf(g.form);
    const look = shuffle(traps.wrongFor(g.form), rand)[0];
    const wrong = [...g.otherForms.slice(0, look ? 1 : 2), ...(look ? [look.word] : [])];
    out.push({
      id: id('gap', i + 1), type: 'gap_choice', words: s.targetWords,
      before: s.sk.slice(0, at), after: s.sk.slice(at + g.form.length), ru: s.ru,
      options: shuffle([g.form, ...wrong], rand), answer: g.form, noteRu: g.noteRu,
      notes: Object.fromEntries([
        ...g.otherForms.map((f) => [f.toLowerCase(), g.noteRu]),
        ...(look ? [[look.word.toLowerCase(), look.rule]] : []),
      ]),
    });
  });
}

if (exercises.length < 15) {
  console.error(`${lessonId}: only ${exercises.length} exercises. Run "npm run sentences -- ${lessonId}" first.`);
  process.exit(1);
}
const result = LessonExercises.parse({
  lessonId,
  builtAt: new Date().toISOString(),
  sentenceModel: sentenceFile?.model ?? null,
  exercises,
});
mkdirSync('data/exercises', { recursive: true });
writeFileSync(`data/exercises/${lessonId}.json`, JSON.stringify(result, null, 2) + '\n');

const counts = exercises.reduce<Record<string, number>>((m, e) => ((m[e.type] = (m[e.type] ?? 0) + 1), m), {});
console.log(`${lessonId}: ${exercises.length} exercises from ${ctx.lessonWords.length} words and ${sentences.length} sentences`);
console.log(counts);
