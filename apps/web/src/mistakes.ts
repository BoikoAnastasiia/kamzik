// "Работа над ошибками": the exercises missed on the first try and not answered right since.
import type { Exercise } from '@sk/shared';

/** The last first try of an exercise that was missed at least once. Kept after it is fixed,
 * so another device that still has it as missed does not bring it back. */
export interface Mistake {
  open: boolean;
  /** When it was answered (ms); the newer one wins when two devices merge. */
  at: number;
}
export type Mistakes = Record<string, Mistake>;

/** Ids of the exercises still to fix, the longest waiting first. */
export const openMistakes = (m: Mistakes): string[] =>
  Object.keys(m).filter((id) => m[id].open).sort((a, b) => m[a].at - m[b].at);

/** The list after an answer; the same object when nothing changes. */
export function withAnswer(m: Mistakes, id: string, right: boolean, now = Date.now()): Mistakes {
  return right && !m[id]?.open ? m : { ...m, [id]: { open: !right, at: now } };
}

/** Exercises that make sense outside their lesson: matching pairs is a warm-up, and a question
 * about a piece of a scene needs the rest of it. */
export const worksAlone = (e: Exercise) => e.type !== 'match_pairs' && e.type !== 'listen_question';
