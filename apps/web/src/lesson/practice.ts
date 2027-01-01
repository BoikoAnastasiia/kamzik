// Builds a practice session (тренировка) from every lesson already done: a third are
// words due for review (spaced repetition), the rest are random and spread over all
// the units, so things that seem long settled come back too.
import type { Exercise } from '@sk/shared';
import { loadLesson } from '../content';
import { openMistakes, worksAlone, type Mistakes } from '../mistakes';
import type { LessonResult, WordStat } from '../store';
import { withoutListening } from './listening';

const SIZE = 15;
const DUE = 5;
/** Lessons opened per unit (and for the due words): enough variety, few downloads. */
const LESSONS_PER_UNIT = 2;
const DUE_LESSONS = 4;

type Rand = () => number;

function shuffled<T>(items: T[], rand: Rand): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "s1-4-review" → "s1-4". */
const unitOf = (lessonId: string) => lessonId.replace(/-[^-]+$/, '');

/** The same task in a lesson and in the unit's review has different ids. */
function sameTask(e: Exercise): string {
  const { id: _id, ...task } = e;
  return JSON.stringify('options' in task ? { ...task, options: [...task.options].sort() } : task);
}

/** Random lessons of every unit that has a finished one. */
export function pickLessons(done: string[], rand: Rand): string[] {
  const units = new Map<string, string[]>();
  for (const id of done) units.set(unitOf(id), [...(units.get(unitOf(id)) ?? []), id]);
  return [...units.values()].flatMap((ids) => shuffled(ids, rand).slice(0, LESSONS_PER_UNIT));
}

/** Up to DUE exercises with due words, then one from each unit in turn. */
export function mixPractice(byLesson: Map<string, Exercise[]>, dueWords: Set<string>, rand: Rand): Exercise[] {
  const taken = new Set<string>();
  const out: Exercise[] = [];
  const take = (e: Exercise) => {
    if (taken.has(sameTask(e))) return false;
    taken.add(sameTask(e));
    out.push(e);
    return true;
  };

  const all = [...byLesson.values()].flat();
  for (const e of shuffled(all.filter((x) => x.words.some((w) => dueWords.has(w))), rand)) {
    if (out.length >= DUE) break;
    take(e);
  }

  const units = new Map<string, Exercise[]>();
  for (const [id, list] of byLesson) units.set(unitOf(id), [...(units.get(unitOf(id)) ?? []), ...list]);
  let queues = shuffled([...units.values()].map((list) => shuffled(list, rand)), rand);
  while (out.length < SIZE && queues.length > 0) {
    for (const q of queues) {
      if (out.length >= SIZE) break;
      while (q.length > 0 && !take(q.pop()!));
    }
    queues = queues.filter((q) => q.length > 0);
  }
  return shuffled(out, rand);
}

export async function buildPractice(
  words: Record<string, WordStat>,
  lessons: Record<string, LessonResult>,
): Promise<Exercise[]> {
  const now = Date.now();
  const due = Object.entries(words).filter(([, s]) => s.due <= now);
  const dueLessons = shuffled([...new Set(due.map(([, s]) => s.lessonId))], Math.random).slice(0, DUE_LESSONS);
  const ids = [...new Set([...pickLessons(Object.keys(lessons), Math.random), ...dueLessons])];

  const byLesson = new Map<string, Exercise[]>();
  await Promise.all(
    ids.map(async (id) => {
      const lesson = await loadLesson(id).catch(() => null);
      const list = lesson?.exercises.filter(worksAlone) ?? [];
      if (list.length > 0) byLesson.set(id, list);
    }),
  );
  return mixPractice(byLesson, new Set(due.map(([w]) => w)), Math.random);
}

/**
 * The exercises of a "Работа над ошибками" session, in the order of `ids`. `closed` are ids to take off
 * the list: a second copy of the same task (a lesson and its review share some), or one no longer in its
 * lesson. A lesson that did not load (null) says nothing about its exercises, so they stay.
 */
export function pickMistakes(ids: string[], byLesson: Map<string, Exercise[] | null>): { exercises: Exercise[]; closed: string[] } {
  const taken = new Set<string>();
  const exercises: Exercise[] = [];
  const closed: string[] = [];
  for (const id of ids) {
    const list = byLesson.get(id.split(':')[0]);
    if (!list) continue;
    const e = list.find((x) => x.id === id);
    if (!e || taken.has(sameTask(e))) closed.push(id);
    else {
      taken.add(sameTask(e));
      exercises.push(e);
    }
  }
  return { exercises, closed };
}

export async function buildMistakes(mistakes: Mistakes): Promise<{ exercises: Exercise[]; closed: string[] }> {
  const ids = openMistakes(mistakes);
  const byLesson = new Map<string, Exercise[] | null>();
  await Promise.all(
    [...new Set(ids.map((id) => id.split(':')[0]))].map(async (id) => {
      byLesson.set(id, await loadLesson(id).then((l) => l.exercises, () => null));
    }),
  );
  const { exercises, closed } = pickMistakes(ids, byLesson);
  if (ids.length > 0 && exercises.length === 0 && closed.length === 0) throw new Error('Не получилось загрузить задания. Проверьте интернет.');
  return { exercises: withoutListening(exercises).slice(0, SIZE), closed };
}
