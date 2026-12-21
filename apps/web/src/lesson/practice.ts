// Builds a practice session from lessons already done: words that are due
// for review come first (spaced repetition), weakest first.
import type { Exercise } from '@sk/shared';
import { loadLesson } from '../content';
import type { LessonResult, WordStat } from '../store';
import { shuffleSeeded } from '../components/util';

const SIZE = 15;

export async function buildPractice(
  words: Record<string, WordStat>,
  lessons: Record<string, LessonResult>,
): Promise<Exercise[]> {
  const now = Date.now();
  const due = Object.entries(words)
    .filter(([, s]) => s.due <= now)
    .sort(([, a], [, b]) => a.level - b.level || a.due - b.due);
  const dueWords = new Set(due.map(([w]) => w));

  // Lessons that hold the due words; if nothing is due, the latest lessons.
  let ids = [...new Set(due.map(([, s]) => s.lessonId))].slice(0, 4);
  if (ids.length === 0) {
    ids = Object.entries(lessons)
      .sort(([, a], [, b]) => b.completedAt.localeCompare(a.completedAt))
      .slice(0, 3)
      .map(([id]) => id);
  }
  if (ids.length === 0) return [];

  const pool = (await Promise.all(ids.map((id) => loadLesson(id).catch(() => null))))
    .flatMap((l) => l?.exercises ?? [])
    // Match pairs is a warm-up, not much of a review.
    .filter((e) => e.type !== 'match_pairs');
  const seed = new Date().toISOString().slice(0, 13);
  const dueFirst = shuffleSeeded(pool.filter((e) => e.words.some((w) => dueWords.has(w))), seed);
  const rest = shuffleSeeded(pool.filter((e) => !dueFirst.includes(e)), seed);
  return [...dueFirst, ...rest].slice(0, SIZE);
}
