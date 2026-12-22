// Helpers shared by scripts/sentences.ts and scripts/build-exercises.ts.
import { existsSync, readFileSync } from 'node:fs';
import { z } from 'zod';
import { Curriculum, Unit, type Lesson, type VocabItem } from '@sk/shared';

/** Hand-made lessons of the new path's sections (words picked by hand, not from slovake.eu). */
const SECTIONS_FILE = 'content/curriculum-sections.json';
const SectionUnits = z.object({ units: z.array(Unit) });

/**
 * The course plan: data/curriculum.json (from slovake.eu) plus the hand-made
 * section units, placed before the first unit of their level.
 */
export function loadCurriculum(): Curriculum {
  const c = Curriculum.parse(JSON.parse(readFileSync('data/curriculum.json', 'utf8')));
  if (!existsSync(SECTIONS_FILE)) return c;
  const extra = SectionUnits.parse(JSON.parse(readFileSync(SECTIONS_FILE, 'utf8'))).units;
  for (const level of c.levels) level.units.unshift(...extra.filter((u) => u.level === level.id));
  return c;
}

/** All lessons in course order (A1 unit 1 lesson 1 … B2). */
export function allLessons(c: Curriculum): Lesson[] {
  return c.levels.flatMap((l) => l.units.flatMap((u) => u.lessons));
}

export interface LessonContext {
  lesson: Lesson;
  unitTitle: string;
  /** Words this lesson practices: its own list, or its unit's list for grammar lessons. */
  lessonWords: VocabItem[];
  /** Words from vocabulary lessons before this one. */
  knownWords: VocabItem[];
  /** Words first taught after this lesson. */
  laterWords: VocabItem[];
  /** Titles/topics of grammar lessons before this one, oldest first. */
  knownGrammar: string[];
}

export function lessonContext(c: Curriculum, lessonId: string): LessonContext {
  const lessons = allLessons(c);
  const idx = lessons.findIndex((l) => l.id === lessonId);
  if (idx < 0) throw new Error(`No lesson ${lessonId} in data/curriculum.json`);
  const lesson = lessons[idx];
  const unitPrefix = lesson.id.replace(/-\d+$/, '-');
  const unit = c.levels
    .flatMap((l) => l.units)
    .find((u) => u.id === lesson.id.replace(/-\d+$/, ''))!;

  const unitWords = lessons
    .filter((l) => l.id.startsWith(unitPrefix))
    .flatMap((l) => l.vocabulary);
  // A lesson with only a few words of its own (some grammar lessons list 2–3)
  // gets the rest of the unit's words too, so word exercises have enough choices.
  const lessonWords =
    lesson.vocabulary.length >= 8
      ? lesson.vocabulary
      : [...new Map([...lesson.vocabulary, ...unitWords].map((w) => [w.sk, w])).values()];

  const before = lessons.slice(0, idx);
  const after = lessons.slice(idx + 1);
  const lessonSet = new Set(lessonWords.map((w) => w.sk));
  const knownWords = before.flatMap((l) => l.vocabulary).filter((w) => !lessonSet.has(w.sk));
  const knownGrammar = before
    .filter((l) => l.kind === 'grammar')
    .map((l) => (l.grammarTopic && l.grammarTopic !== l.title ? `${l.title} (${l.grammarTopic})` : l.title));
  const laterWords = after
    .flatMap((l) => l.vocabulary)
    .filter((w) => !lessonSet.has(w.sk) && !knownWords.some((k) => k.sk === w.sk));

  return { lesson, unitTitle: unit.title, lessonWords, knownWords, laterWords, knownGrammar };
}

/** Lowercase, strip diacritics and punctuation, collapse spaces. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokens(s: string): string[] {
  return fold(s).split(' ').filter(Boolean);
}

/**
 * Rough stem of a one-word noun/adjective: drop the final vowel(s).
 * Only stems of 4+ letters are used, to keep short words from matching everything.
 */
export function stemOf(word: string): string | null {
  const w = fold(word);
  if (w.includes(' ')) return null;
  const stem = w.replace(/[aeiouy]+$/, '');
  return stem.length >= 4 ? stem : null;
}

/** Tokens of `sk` that look like a word from `later` and not like any word in `allowed`. */
export function laterWordHits(sk: string, later: VocabItem[], allowed: VocabItem[]): string[] {
  const laterStems = later.map((w) => [stemOf(w.sk), w.sk] as const).filter((x) => x[0]);
  const allowedStems = allowed.map((w) => stemOf(w.sk)).filter(Boolean) as string[];
  const hits: string[] = [];
  for (const t of tokens(sk)) {
    if (isBasic(t)) continue;
    if (allowedStems.some((s) => t.startsWith(s) && t.length <= s.length + 4)) continue;
    const hit = laterStems.find(([s]) => t.startsWith(s!) && t.length <= s!.length + 4);
    if (hit) hits.push(`${t} (~${hit[1]})`);
  }
  return hits;
}

/**
 * Basic words Haiku may use in any lesson, as named in the prompt.
 * BASIC_FORMS holds their common forms, folded (no diacritics).
 */
export const BASIC_WORDS =
  'personal pronouns (ja, ty, on, ona, ono, my, vy, oni, ony and their forms), byť, mať, volať sa, bývať, môj/moja/moje, tvoj, jeho, jej, náš, váš, ich, to, toto, ten, tá, je, a, aj, ale, nie, áno, kto, čo, ako, kde, tu, tam, doma, v, na, s, z, do, o, veľký, malý, nový, starý, pekný, dobrý, numbers 1–10, rok';

export const BASIC_FORMS = new Set(
  `ja ty on ona ono my vy oni ony ma mna teba ho ju ich nas vas mu jej im mi ti sa si
  som si je sme ste su byt
  mam mas ma mame mate maju mat
  volam volas vola volame volate volaju volat
  byvam byvas byva byvame byvate byvaju byvat
  moj moja moje moji moju mojho mojej mojim mojom mojich
  tvoj tvoja tvoje tvoji tvoju tvojho tvojej tvojom
  jeho jej ich nas nasa nase nasi nasho vas vasa vase vasi vasho
  to toto ten tento ta tato tie tieto ti tito tom tej toho tu
  a aj ale nie ano kto co ako kde tu tam doma v vo na s so z zo do o
  jeden jedna jedno jedneho jednu jednej dva dvaja dve tri traja styri pat sest sedem osem devat desat
  rok roky rokov roku`.split(/\s+/).filter(Boolean),
);
const BASIC_ADJ_STEMS = ['velk', 'mal', 'nov', 'star', 'pekn', 'dobr'];

/** A basic word, its adjective forms, or a negated basic verb (nemám, nie je). */
function isBasic(t: string): boolean {
  if (BASIC_FORMS.has(t) || (t.startsWith('ne') && BASIC_FORMS.has(t.slice(2)))) return true;
  return BASIC_ADJ_STEMS.some((s) => t.startsWith(s) && t.length <= s.length + 3);
}

/** Stems a word may appear under, including the Slovak "fleeting e" (otec → otca, chlapec → chlapca). */
function stemsOf(word: string): string[] {
  const w = fold(word);
  if (w.includes(' ')) return [];
  // Shorter stems than stemOf() allows: here a loose match only lets a word through.
  const s = w.replace(/[aeiouy]+$/, '');
  if (s.length < 3) return [];
  const m = s.match(/^(.*)e([^aeiouy])$/);
  return m && m[1].length >= 1 ? [s, m[1] + m[2]] : [s];
}

function matchesStem(t: string, stems: string[]): boolean {
  return stems.some((s) => t.startsWith(s) && t.length <= s.length + 4);
}

/**
 * Tokens of `sk` that are neither basic words nor forms of an allowed word.
 * Capitalized words after the first are treated as names and skipped.
 */
export function unknownWords(sk: string, allowed: VocabItem[]): string[] {
  const stems = allowed.flatMap((w) => stemsOf(w.sk));
  const exact = new Set(allowed.flatMap((w) => tokens(w.sk)));
  const out: string[] = [];
  sk.split(/\s+/).forEach((raw, i) => {
    const t = fold(raw);
    if (!t) return;
    if (i > 0 && /^\p{Lu}/u.test(raw.replace(/^[„"«(]+/, ''))) return;
    if (isBasic(t) || exact.has(t)) return;
    if (matchesStem(t, stems)) return;
    out.push(t);
  });
  return out;
}

/** Small seeded RNG so the same lesson always builds the same exercises. */
export function rng(seedText: string): () => number {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
