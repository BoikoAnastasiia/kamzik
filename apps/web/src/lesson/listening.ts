import type { Exercise } from '@sk/shared';

// "Не могу слушать": for 15 minutes lessons skip the exercises that only work with sound.
// Kept in localStorage, so it survives a reload but not past the 15 minutes.
const KEY = 'sk-no-listen-until';
const PAUSE_MS = 15 * 60 * 1000;

/** Exercises that cannot be done without hearing the voice. Scenes are audio lessons on purpose, so they stay. */
export const needsListening = (ex: Exercise) =>
  ex.type === 'listen_type' || (ex.type === 'word_bank' && ex.mode === 'listen');

export const listeningPaused = () => Number(localStorage.getItem(KEY) ?? 0) > Date.now();

export const pauseListening = () => localStorage.setItem(KEY, String(Date.now() + PAUSE_MS));

/** Drops the listening exercises while the pause lasts, unless that would leave nothing. */
export function withoutListening(exercises: Exercise[]): Exercise[] {
  if (!listeningPaused()) return exercises;
  const rest = exercises.filter((e) => !needsListening(e));
  return rest.length ? rest : exercises;
}
