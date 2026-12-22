// Curriculum skeleton extracted from slovake.eu (page 1 of each lesson).
// Only structure and facts: titles, order, grammar topic, vocabulary.
import { z } from 'zod';

export const LEVELS = ['a1', 'a2', 'b1', 'b2'] as const;
export const LevelId = z.enum(LEVELS);
export type LevelId = z.infer<typeof LevelId>;

/** Mž / Mn / Ž / S / "mn. číslo" as the site marks them. */
export const Gender = z.enum([
  'masc_animate', // Mž
  'masc_inanimate', // Mn
  'fem', // Ž
  'neut', // S
  'plural_only', // mn. číslo (pomnožné)
]);
export type Gender = z.infer<typeof Gender>;

export const PartOfSpeech = z.enum([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'pronoun',
  'numeral',
  'preposition',
  'conjunction',
  'particle',
  'interjection',
  'phrase',
  'other',
]);
export type PartOfSpeech = z.infer<typeof PartOfSpeech>;

export const AspectPair = z.object({
  imperfective: z.string().min(1).optional(),
  perfective: z.string().min(1).optional(),
});

export const VocabItem = z.object({
  sk: z.string().min(1),
  ru: z.string().min(1),
  pos: PartOfSpeech,
  /** Heading the site grouped the word under, kept for re-mapping. */
  group: z.string(),
  gender: Gender.optional(),
  /** Not on page 1 of the site; filled in later. */
  aspectPair: AspectPair.optional(),
});
export type VocabItem = z.infer<typeof VocabItem>;

export const LessonKind = z.enum([
  'vocabulary',
  'grammar',
  'communication',
  'pronunciation',
  'review',
  'test',
]);
export type LessonKind = z.infer<typeof LessonKind>;

export const Lesson = z.object({
  /** e.g. "a1-2-1" */
  /** e.g. "a1-2-1"; hand-made section lessons: "s1-1-1" */
  id: z.string().regex(/^(a1|a2|b1|b2|s\d+)-\d+-\d+$/),
  level: LevelId,
  unitOrder: z.number().int().positive(),
  order: z.number().int().positive(),
  /** Title without the "2-1." prefix, as shown on the site. */
  title: z.string().min(1),
  kind: LessonKind,
  /** Number of pages (steps) the lesson has on the site. */
  pageCount: z.number().int().positive(),
  /** First heading of the lesson's explanation (grammar lessons). */
  grammarTopic: z.string().optional(),
  vocabulary: z.array(VocabItem),
  /** Page on slovake.eu; none for hand-made section lessons. */
  sourceUrl: z.string().url().optional(),
});
export type Lesson = z.infer<typeof Lesson>;

export const Unit = z.object({
  /** e.g. "a1-2" */
  id: z.string().regex(/^(a1|a2|b1|b2|s\d+)-\d+$/),
  level: LevelId,
  order: z.number().int().positive(),
  title: z.string().min(1),
  lessons: z.array(Lesson).min(1),
});
export type Unit = z.infer<typeof Unit>;

export const Level = z.object({
  id: LevelId,
  title: z.string().min(1),
  units: z.array(Unit).min(1),
});
export type Level = z.infer<typeof Level>;

export const Curriculum = z.object({
  source: z.literal('slovake.eu'),
  extractedAt: z.string().datetime(),
  levels: z.array(Level).length(LEVELS.length),
});
export type Curriculum = z.infer<typeof Curriculum>;
