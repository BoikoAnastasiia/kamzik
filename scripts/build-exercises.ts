// Builds one lesson's exercises by code, no AI and no network:
//   word exercises from the lesson's vocabulary,
//   sentence exercises from data/sentences/<lessonId>.json (written by scripts/sentences.ts).
// Same input always gives the same output (seeded shuffle).
//
//   npm run build-exercises -- a1-4-1
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { type Exercise, LessonExercises, Sentence, type VocabItem } from '@sk/shared';
import { fold, lessonContext, loadCurriculum, rng, shuffle } from './lib/lessons';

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

const ctx = lessonContext(loadCurriculum(), lessonId);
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
  const picked = [...same, ...rest].slice(0, 3).map((w) => w[key]);
  return shuffle([target[key], ...picked], rand);
}
const mcWords = words.slice(10, 14).length === 4 ? words.slice(10, 14) : words.slice(0, 4);
mcWords.forEach((w, i) => {
  const fromSk = i < 2;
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

// listen_type with one single word.
const listenWord = words[14] ?? words[0];
out.push({
  id: id('listen', 1),
  type: 'listen_type',
  words: [listenWord.sk],
  sk: listenWord.sk,
  ru: listenWord.ru,
  acceptedAnswers: [listenWord.sk],
});

// ---- Sentence exercises (from Haiku's sentences) ----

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

const tile = (w: string) => w.replace(/[.,!?;:"„“«»…]+/g, '');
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

// ---- Order: warm-up word exercises first, then the rest mixed ----
const warmUp: Exercise[] = out.filter((e) => e.type === 'match_pairs' || e.type === 'multiple_choice');
const main = shuffle(
  out.filter((e) => !warmUp.includes(e)),
  rand,
);
const exercises = [warmUp[0], ...shuffle(warmUp.slice(1), rand), ...main].filter(Boolean);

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
