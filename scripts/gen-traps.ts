// Suggests accent look-alikes for words that content/traps.json does not cover,
// using spelling rules that are always true, so each wrong form comes with a
// correct explanation. Writes content/traps.generated.json, which is reviewed
// by hand and committed; hand-written entries in traps.json always win.
//
//   npm run gen-traps -- a2-1-1 a2-1-2 ...   (or --first-a2 30 [s1-1-1 ...])
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { allLessons, loadCurriculum } from './lib/lessons';

const LONG: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', y: 'ý' };
const SHORT: Record<string, string> = Object.fromEntries(Object.entries(LONG).map(([s, l]) => [l, s]));
const SOFT: Record<string, string> = { ľ: 'l', ť: 't', ď: 'd', ň: 'n' };
const HARD_TO_SOFT: Record<string, string> = { l: 'ľ', t: 'ť', d: 'ď', n: 'ň' };
const VOWEL = /[aáäeéiíoóôuúyý]/;
// Real Slovak words that a rule could produce by accident.
const REAL = new Set(['ticha', 'prehra', 'vari', 'prakticky', 'pekne', 'krasne', 'rano', 'rad', 'rada', 'mat', 'pas', 'sud', 'kus', 'mala', 'male', 'dobre', 'cela', 'zle', 'vas', 'nas', 'pani', 'stal', 'sad', 'tato']);

// Names at the start of a sentence are not caught by the capital-letter check.
const NAMES = new Set(['Tomáš', 'Mária', 'Lucia', 'Horváth', 'Novák', 'Nováková', 'Novákom', 'Kováč', 'Peter', 'Jana', 'Eva', 'Ján']);

const args = process.argv.slice(2);
const c = loadCurriculum();
const lessons =
  args[0] === '--first-a2'
    ? [...allLessons(c).filter((l) => l.id.startsWith('a2-')).slice(0, Number(args[1] ?? 30)).map((l) => l.id), ...args.slice(2)]
    : args;

// Every Slovak word of the course: a trap must not be one of them.
const real = new Set<string>(REAL);
const used = new Map<string, boolean>(); // word -> is a name (capital in mid-sentence)
const split = (s: string) => s.split(/[\s.,!?;:„“"()—–]+/).filter(Boolean);
for (const f of readdirSync('content/sentences')) {
  const unit = JSON.parse(readFileSync(`content/sentences/${f}`, 'utf8'));
  for (const [id, sentences] of Object.entries(unit.lessons) as [string, any[]][]) {
    for (const s of sentences) {
      for (const t of [s.sk, ...(s.skAlternatives ?? []), ...(s.gap ? [s.gap.baseForm, ...s.gap.otherForms] : [])])
        split(t).forEach((w) => real.add(w.toLowerCase()));
      if (!lessons.includes(id)) continue;
      split(s.sk).forEach((w, i) => {
        const name = i > 0 && /^\p{Lu}/u.test(w);
        used.set(w, (used.get(w) ?? false) || name);
      });
    }
  }
}
for (const l of c.levels) for (const u of l.units) for (const x of u.lessons) for (const v of x.vocabulary) split(v.sk).forEach((w) => real.add(w.toLowerCase()));

const manual = JSON.parse(readFileSync('content/traps.json', 'utf8'));

/** Vowel groups of a word: diphthongs (ia ie iu ô) and long vowels count as long. */
function syllables(w: string): { at: number; text: string; long: boolean }[] {
  const out: { at: number; text: string; long: boolean }[] = [];
  for (let i = 0; i < w.length; i++) {
    const two = w.slice(i, i + 2).toLowerCase();
    if (/^i[aeu]$/.test(two) && i > 0) {
      out.push({ at: i, text: w.slice(i, i + 2), long: true });
      i++;
    } else if (VOWEL.test(w[i].toLowerCase())) {
      const ch = w[i].toLowerCase();
      out.push({ at: i, text: w[i], long: ch in SHORT || ch === 'ô' });
    }
  }
  return out;
}

const replaceAt = (w: string, i: number, len: number, by: string) => w.slice(0, i) + by + w.slice(i + len);
const keepCase = (orig: string, ch: string) => (orig === orig.toUpperCase() ? ch.toUpperCase() : ch);

function suggest(word: string): [string, string][] {
  const w = word;
  const lower = w.toLowerCase();
  const syl = syllables(w);
  const out: [string, string][] = [];
  const add = (t: string, rule: string) => {
    if (t !== w && !real.has(t.toLowerCase()) && !out.some(([x]) => x === t)) out.push([t, rule]);
  };
  const last = syl[syl.length - 1];
  const prev = syl[syl.length - 2];

  // 1. Rhythmic law: after a long syllable the ending is short; the trap lengthens it.
  if (last && prev && prev.long && !last.long && last.text.length === 1 && last.text.toLowerCase() in LONG && last.at >= w.length - 3)
    add(replaceAt(w, last.at, 1, keepCase(last.text, LONG[last.text.toLowerCase()])), 'rhythm');

  // 2. A long ending after a short syllable; the trap shortens it. One-syllable
  // words have no ending: their long vowel is just part of the word.
  if (last && last.long && last.text.length === 1 && last.text.toLowerCase() in SHORT && (!prev || !prev.long)) {
    const tail = lower.slice(last.at + 1);
    const verb = /[áí]/.test(last.text) && /^(m|š|me|te)$/.test(tail) && !/[ae]ním$/.test(lower) && (syl.length > 1 || /^(mám|máš|dám|dáš)$/.test(lower));
    const ending = syl.length > 1 && /^(|m|ch|ho|mu|ej)$/.test(tail);
    const rule = verb ? 'verbLong' : ending ? 'longEnd' : 'rootLong';
    add(replaceAt(w, last.at, 1, keepCase(last.text, SHORT[last.text.toLowerCase()])), rule);
  }

  // 3. Softness is not written before e and i.
  for (let i = 0; i < w.length - 1; i++) {
    const ch = w[i].toLowerCase();
    if (ch in HARD_TO_SOFT && /[eií]/.test(w[i + 1]) && !/[eií]/.test(w[i + 2] ?? '')) {
      add(replaceAt(w, i, 1, keepCase(w[i], HARD_TO_SOFT[ch])), 'softEI');
      break;
    }
  }

  // 4. A diphthong never takes a mark.
  for (const s of syl) {
    if (s.text.length === 2) {
      const v = s.text[1].toLowerCase();
      add(replaceAt(w, s.at + 1, 1, LONG[v]), 'diphthong');
      break;
    }
  }

  // 5. ô in the root.
  const o = lower.indexOf('ô');
  if (o >= 0) add(replaceAt(w, o, 1, keepCase(w[o], 'o')), 'oDiph');

  // 6. Soft consonants written with a mark (ľ ť ď ň before a, o, u or at the end).
  for (let i = 0; i < w.length; i++) {
    const ch = w[i].toLowerCase();
    if (ch in SOFT) {
      add(replaceAt(w, i, 1, keepCase(w[i], SOFT[ch])), 'soft');
      break;
    }
  }

  // 7. A long vowel inside the word, dropped.
  for (const s of syl.slice(0, -1)) {
    const ch = s.text.toLowerCase();
    if (s.text.length === 1 && ch in SHORT) {
      add(replaceAt(w, s.at, 1, keepCase(s.text, SHORT[ch])), 'rootLong');
      break;
    }
  }
  return out.slice(0, 2);
}

const generated: Record<string, [string, string][]> = {};
let skippedNames = 0;
for (const [w, isName] of [...used].sort(([a], [b]) => a.localeCompare(b, 'sk'))) {
  if (w in manual.words || w.length < 3 || w.includes('-') || NAMES.has(w) || /zz/.test(w)) continue;
  if (isName) {
    skippedNames++;
    continue;
  }
  const s = suggest(w);
  if (s.length) generated[w] = s;
}
writeFileSync('content/traps.generated.json', JSON.stringify({ lessons, words: generated }, null, 1) + '\n');
console.log(`${Object.keys(generated).length} words with look-alikes (${skippedNames} names skipped) → content/traps.generated.json`);
