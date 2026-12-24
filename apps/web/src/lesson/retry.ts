import { words } from '@sk/shared';

/** More empty places than this and the phrase is built again from nothing. */
const MAX_HOLES = 2;

/** An empty place in a word-bank answer. Tiles are 0, 1, 2…, places are -1, -2… */
export const isHole = (tile: string | number) => Number(tile) < 0;

const key = (w: string) => words(w).join(' ');

/**
 * What a missed word-bank exercise starts with the next time: the learner's right words
 * stay, and each wrong or missing one is an empty place. Null when too much was wrong.
 * `chosen` are tile indexes (places the learner left empty are skipped).
 */
export function keepRight(tiles: string[], chosen: string[], accepted: string[]): string[] | null {
  const mine = chosen.filter((c) => !isHole(c)).map((c) => ({ tile: c, word: key(tiles[Number(c)]) }));

  let best: { expected: string[]; kept: typeof mine; holes: number } | null = null;
  for (const text of accepted) {
    const expected = words(text);
    const left = [...expected];
    const kept = mine.filter(({ word }) => {
      const i = left.indexOf(word);
      if (i >= 0) left.splice(i, 1);
      return i >= 0;
    });
    if (!best || left.length < best.holes) best = { expected, kept, holes: left.length };
  }
  if (!best) return null;
  const { expected, kept, holes } = best;
  if (holes === 0 || holes > MAX_HOLES || kept.length < holes) return null;

  let n = 0;
  const hole = () => String(-++n);
  // The usual word order: empty places are exactly where the words are missing.
  const queue = [...kept];
  const inOrder = expected.map((w) => (queue[0]?.word === w ? queue.shift()!.tile : hole()));
  if (queue.length === 0) return inOrder;
  // Another word order (accepted too): keep it, empty places where the wrong words stood.
  n = 0;
  const own = mine.flatMap((m) => (kept.includes(m) ? [m.tile] : n < holes ? [hole()] : []));
  while (n < holes) own.push(hole());
  return own;
}
