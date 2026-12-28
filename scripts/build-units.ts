// Builds the lessons of the hand-made units in content/units/*.json:
//   dialog  — the learner answers for one speaker of a trainer scene
//             (reply from tiles, or pick the reply that fits)
//   scene   — a scene in small parts, one question about each part
//   review  — exercises of the unit's regular lessons, mixed
// Voices come from the trainer's cache (scripts/lib/audio.ts), copied as MP3.
// Run build-exercises for the regular lessons first.
//   npm run build-units
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { LessonExercises, checkAnswer, isWoman, type DialogLine, type Exercise } from '@sk/shared';
import { VIKTORIA, exportAudio, findAudio, readScene, shown, type SceneLine } from './lib/audio';
import { rng, shuffle } from './lib/lessons';

interface Turn {
  tiles?: string[];
  distractors?: string[];
  notes?: Record<string, string>;
  /** Other right wordings from the same tiles, e.g. without an optional "ja". */
  accept?: string[];
  /** Wrong replies; the right one is the speaker's real line. Learners do not know the scene: judging
   * only by the two lines on the screen, each wrong one must contradict them or make no sense.
   * A reply that is merely less likely is not wrong. */
  choice?: string[];
}
interface Question {
  q: string;
  options: string[];
  answer: string;
  note?: string;
}
export interface UnitFile {
  section: { id: string; order: number; title: string };
  unit: { id: string; order: number; title: string };
  lessons: { id: string; icon: 'lesson' | 'dialog' | 'scene' | 'trophy'; title?: string }[];
  dialog?: { scene: number; me: string; turns: Turn[] };
  /** One part, one question, like a quiz. The answer must be heard in the part itself; the parts follow
   * each other and together make the whole scene. */
  scene?: { scene: number; parts: { lines: [number, number]; question: Question }[] };
  review?: { from: string[] };
}

let voiced = 0;
let silent = 0;
function line(l: SceneLine): DialogLine {
  if (isWoman(l.who) !== (l.voice === VIKTORIA))
    throw new Error(`"${l.who}" would get the wrong face for the voice ${l.voice}: see packages/shared/src/speakers.ts`);
  const key = findAudio(l.sk, l.voice);
  if (key) voiced++;
  else silent++;
  return { who: l.who, sk: shown(l.sk), ru: l.ru, ...(key ? { audio: exportAudio(key) } : {}) };
}

function save(lessonId: string, exercises: Exercise[]) {
  const data = LessonExercises.parse({ lessonId, builtAt: new Date().toISOString(), sentenceModel: null, exercises });
  writeFileSync(`data/exercises/${lessonId}.json`, JSON.stringify(data, null, 1) + '\n');
  console.log(`${lessonId}: ${exercises.length} exercises`);
}

function buildDialog(u: UnitFile, id: string): Exercise[] {
  const d = u.dialog!;
  const scene = readScene(d.scene);
  const mine = scene.lines.map((l, i) => [l, i] as const).filter(([l]) => l.role === d.me);
  if (mine.length !== d.turns.length) throw new Error(`${id}: ${mine.length} lines of ${d.me}, ${d.turns.length} turns`);
  const rand = rng(id);
  return mine.map(([l, i], n) => {
    const t = d.turns[n];
    // The two lines before: what the learner answers to.
    const context = scene.lines.slice(Math.max(0, i - 2), i).map(line);
    const me = line(l);
    const base = { id: `${id}:turn-${n + 1}`, words: [], context, me: l.who, ...(me.audio ? { audio: me.audio } : {}) };
    if (t.tiles) {
      const check = checkAnswer(t.tiles.join(' '), [me.sk]);
      if (check.verdict !== 'correct') throw new Error(`${id} turn ${n + 1}: tiles do not make "${me.sk}"`);
      return {
        ...base,
        type: 'word_bank',
        mode: 'dialog',
        prompt: l.ru,
        ru: l.ru,
        answer: t.tiles,
        acceptedAnswers: [me.sk, ...(t.accept ?? [])],
        distractors: t.distractors ?? [],
        notes: Object.fromEntries(Object.entries(t.notes ?? {}).map(([k, v]) => [k.toLowerCase(), v])),
      } satisfies Exercise;
    }
    return {
      ...base,
      type: 'multiple_choice',
      promptLang: 'sk',
      prompt: `Что ответит ${l.who}?`,
      options: shuffle([me.sk, ...(t.choice ?? [])], rand),
      answer: me.sk,
      answerRu: l.ru,
    } satisfies Exercise;
  });
}

function buildScene(u: UnitFile, id: string): Exercise[] {
  const s = u.scene!;
  const scene = readScene(s.scene);
  const rand = rng(id);
  let next = 1;
  return s.parts.map((p, pi) => {
    if (p.lines[0] !== next) throw new Error(`${id}: part ${pi + 1} must start at line ${next}`);
    next = p.lines[1] + 1;
    const q = p.question;
    const lines = scene.lines.slice(p.lines[0] - 1, p.lines[1]).map(line);
    if (!q.options.includes(q.answer)) throw new Error(`${id}: answer "${q.answer}" not among options`);
    return {
      id: `${id}:q-${pi + 1}`,
      words: [],
      type: 'listen_question',
      part: pi + 1,
      parts: s.parts.length,
      lines,
      question: q.q,
      options: shuffle(q.options, rand),
      answer: q.answer,
      ...(q.note ? { noteRu: q.note } : {}),
    } satisfies Exercise;
  });
}

/** A few exercises of each regular lesson and the dialog replies, mixed. */
function buildReview(u: UnitFile, id: string, dialog: Exercise[]): Exercise[] {
  const rand = rng(id);
  const pick = (from: Exercise[], type: Exercise['type'], k: number) => shuffle(from.filter((e) => e.type === type), rand).slice(0, k);
  const picked: Exercise[] = [];
  for (const lessonId of u.review!.from) {
    const ex = LessonExercises.parse(JSON.parse(readFileSync(`data/exercises/${lessonId}.json`, 'utf8'))).exercises;
    picked.push(
      ...pick(
        ex.filter((e) => e.type !== 'word_bank' || e.mode === 'ru_sk'),
        'word_bank',
        2,
      ),
      ...pick(ex, 'gap_choice', 1),
      ...pick(ex, 'spell_choice', 1),
    );
  }
  picked.push(...pick(dialog, 'word_bank', 3));
  const first = LessonExercises.parse(JSON.parse(readFileSync(`data/exercises/${u.review!.from[0]}.json`, 'utf8')))
    .exercises.find((e) => e.type === 'match_pairs');
  const all = [...(first ? [first] : []), ...shuffle(picked, rand)];
  return all.slice(0, 25).map((e) => ({ ...e, id: `${id}:${e.id}` }));
}

for (const f of readdirSync('content/units').filter((f) => f.endsWith('.json'))) {
  const u = JSON.parse(readFileSync(`content/units/${f}`, 'utf8')) as UnitFile;
  let dialog: Exercise[] = [];
  for (const l of u.lessons) {
    if (l.id.endsWith('-dialog')) save(l.id, (dialog = buildDialog(u, l.id)));
    else if (l.id.endsWith('-scene')) save(l.id, buildScene(u, l.id));
    else if (l.id.endsWith('-review')) save(l.id, buildReview(u, l.id, dialog));
    else if (!existsSync(`data/exercises/${l.id}.json`)) throw new Error(`${l.id}: run build-exercises first`);
  }
}
console.log(`Audio: ${voiced} lines from the trainer cache, ${silent} without (browser voice)`);
