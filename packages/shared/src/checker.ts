// Answer checker. Pure functions, no I/O: the same code runs in the browser
// and in tests.
//
// Rules:
// - Case, punctuation and extra spaces never matter.
// - The same words in a different order are accepted.
// - Accent marks DO matter (á/a, č/c, ä/a, ô/o...). An answer that is right
//   except for accents is wrong, and the result says which words.
// - Anything else that differs is wrong. A different real form of a word
//   (káva for kávu) is a different word, so it is wrong too.

export type CheckResult =
  | { verdict: 'correct'; matched: string; reordered: boolean }
  | { verdict: 'accents'; matched: string; diff: DiffPart[] }
  | { verdict: 'wrong'; matched: string; diff: DiffPart[] };

/** One word of the answer compared with the closest accepted answer. */
export type DiffPart =
  | { kind: 'ok'; word: string }
  /** Same letters, wrong or missing accent marks. */
  | { kind: 'accent'; got: string; expected: string }
  | { kind: 'wrong'; got: string; expected: string }
  /** In the accepted answer, not typed. */
  | { kind: 'missing'; expected: string }
  /** Typed, not in the accepted answer. */
  | { kind: 'extra'; got: string };

/** Lowercase words with punctuation removed; accents kept. */
export function words(text: string): string[] {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[’`´]/g, "'")
    // A hyphen between letters joins a word (e-mail, веб-камера); any other
    // punctuation, dashes included, separates words.
    .replace(/(?<=\p{L})-(?=\p{L})/gu, '\u0000')
    .replace(/[^\p{L}\p{N}'\u0000]+/gu, ' ')
    .replace(/\u0000/g, '-')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/** Removes accent marks: "Kávu" -> "kavu". */
export function stripAccents(word: string): string {
  return word.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
}

const sameBag = (a: string[], b: string[], key: (w: string) => string = (w) => w) =>
  a.length === b.length && [...a].map(key).sort().join(' ') === [...b].map(key).sort().join(' ');

/**
 * Checks `input` against every accepted answer (the main answer first).
 * Returns the best verdict; for a wrong answer, `matched` is the closest
 * accepted answer and `diff` shows the difference word by word.
 */
export function checkAnswer(input: string, accepted: string[]): CheckResult {
  if (accepted.length === 0) throw new Error('checkAnswer: no accepted answers');
  const got = words(input);
  const candidates = accepted.map((a) => ({ text: a, words: words(a) }));

  for (const c of candidates) {
    if (got.join(' ') === c.words.join(' ')) return { verdict: 'correct', matched: c.text, reordered: false };
  }
  for (const c of candidates) {
    if (sameBag(got, c.words)) return { verdict: 'correct', matched: c.text, reordered: true };
  }
  for (const c of candidates) {
    if (sameBag(got, c.words, stripAccents)) {
      // Put the accepted words in the learner's order so the diff lines up.
      return { verdict: 'accents', matched: c.text, diff: diffWords(got, inOrderOf(got, c.words)) };
    }
  }

  let best = candidates[0];
  let bestCost = Infinity;
  for (const c of candidates) {
    const cost = distance(got, c.words);
    if (cost < bestCost) [best, bestCost] = [c, cost];
  }
  return { verdict: 'wrong', matched: best.text, diff: diffWords(got, best.words) };
}

/** `expected` reordered to follow `got`, matching words by their letters. */
function inOrderOf(got: string[], expected: string[]): string[] {
  const left = [...expected];
  const take = (pred: (w: string) => boolean) => {
    const i = left.findIndex(pred);
    return i < 0 ? undefined : left.splice(i, 1)[0];
  };
  const out = got.map((g) => take((w) => w === g) ?? take((w) => stripAccents(w) === stripAccents(g)));
  return [...out.filter((w): w is string => w !== undefined), ...left];
}

// Word-level edit distance. A word that differs only in accents costs less
// than a different word, so the closest answer is the one with fewer real errors.
function subCost(a: string, b: string): number {
  if (a === b) return 0;
  return stripAccents(a) === stripAccents(b) ? 0.5 : 1;
}

function table(a: string[], b: string[]): number[][] {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + subCost(a[i - 1], b[j - 1]));
    }
  }
  return d;
}

function distance(a: string[], b: string[]): number {
  return table(a, b)[a.length][b.length];
}

/** Word-by-word comparison of what was typed with an accepted answer. */
export function diffWords(got: string[], expected: string[]): DiffPart[] {
  const d = table(got, expected);
  const out: DiffPart[] = [];
  let i = got.length;
  let j = expected.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + subCost(got[i - 1], expected[j - 1])) {
      const [g, e] = [got[i - 1], expected[j - 1]];
      out.push(
        g === e
          ? { kind: 'ok', word: e }
          : stripAccents(g) === stripAccents(e)
            ? { kind: 'accent', got: g, expected: e }
            : { kind: 'wrong', got: g, expected: e },
      );
      i--;
      j--;
    } else if (j > 0 && d[i][j] === d[i][j - 1] + 1) {
      out.push({ kind: 'missing', expected: expected[j - 1] });
      j--;
    } else {
      out.push({ kind: 'extra', got: got[i - 1] });
      i--;
    }
  }
  return out.reverse();
}
