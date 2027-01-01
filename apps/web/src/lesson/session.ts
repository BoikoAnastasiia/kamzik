// The lesson being played, kept in sessionStorage: a page reload (pulling the page down
// on a phone reloads it) brings the learner back to the same step with the same answer.
import type { Exercise } from '@sk/shared';
import type { Answer, Feedback } from './evaluate';

const KEY = 'sk-lesson-session';

export interface LessonSession {
  /** Lesson id, "practice" or "mistakes". */
  id: string;
  total: number;
  queue: Exercise[];
  step: number;
  answer: Answer | null;
  fb: Feedback | null;
  mistakes: string[];
  seen: string[];
  accentSlips: string[];
  /** Right words kept for the next try, by exercise id (see retry.ts). */
  kept?: Record<string, string[]>;
}

export function loadSession(id: string): LessonSession | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as LessonSession | null;
    return s?.id === id && s.queue.length > 0 ? s : null;
  } catch {
    return null;
  }
}

export function saveSession(s: LessonSession) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage full or blocked: the lesson still plays, it just does not survive a reload.
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was saved then.
  }
}
