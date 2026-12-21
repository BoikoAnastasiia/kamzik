// Hand-written look-alike words from content/traps.json, for tap exercises.
import { existsSync, readFileSync } from 'node:fs';
import { z } from 'zod';

const Pair = z.tuple([z.string(), z.string()]);
const TrapFile = z.object({
  _about: z.string().optional(),
  rules: z.record(z.string(), z.string()),
  words: z.record(z.string(), z.array(Pair)),
  forms: z.record(z.string(), z.array(Pair)),
});

export interface Trap {
  word: string;
  /** Russian explanation shown when the learner picks this word. */
  rule: string;
}

export function loadTraps() {
  const f = TrapFile.parse(JSON.parse(readFileSync('content/traps.json', 'utf8')));
  // Rule-made look-alikes (npm run gen-traps); hand-written ones win.
  if (existsSync('content/traps.generated.json')) {
    const g = JSON.parse(readFileSync('content/traps.generated.json', 'utf8')) as { words: Record<string, [string, string][]> };
    f.words = { ...g.words, ...f.words };
  }
  const resolve = (pairs: [string, string][] | undefined): Trap[] =>
    (pairs ?? []).map(([word, rule]) => ({ word, rule: f.rules[rule] ?? rule }));
  return {
    /** Accent look-alikes of `word` (exact spelling, case as written in the file). */
    wrongFor: (word: string) => resolve(f.words[word]),
    /** Real words that are wrong in place of `word`. */
    formsFor: (word: string) => resolve(f.forms[word]),
    all: f,
  };
}
