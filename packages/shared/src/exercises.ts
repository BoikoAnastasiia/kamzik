// Exercises the app plays. Word exercises are built by code from the
// curriculum; sentence exercises are built by code from the hand-written
// sentences in content/sentences (see scripts/import-sentences.ts).
import { z } from 'zod';

const Base = z.object({
  /** Stable id inside the lesson, e.g. "a1-4-1:mc-3". */
  id: z.string().min(1),
  /** Vocabulary items (their `sk`) this exercise practices, for spaced repetition. */
  words: z.array(z.string()),
});

/** One Slovak sentence with its translations, as stored in data/sentences. */
export const Sentence = z.object({
  id: z.string().min(1),
  sk: z.string().min(1),
  ru: z.string().min(1),
  /** Other correct Slovak translations of `ru` (word order, synonyms). */
  skAlternatives: z.array(z.string()),
  /** Other correct Russian translations of `sk`. */
  ruAlternatives: z.array(z.string()),
  /** Lesson words used, as written in the vocabulary list. */
  targetWords: z.array(z.string()),
  /** The word to blank out for fill_gap, if the sentence has a good one. */
  gap: z
    .object({
      /** Exactly as it appears in `sk`. */
      form: z.string().min(1),
      /** Dictionary form shown as the hint, e.g. "sestra". */
      baseForm: z.string().min(1),
      /** Other real forms of the same word: wrong here, even with one typo of difference. */
      otherForms: z.array(z.string()),
      /** Short Russian note on why this form, e.g. "винительный падеж". */
      noteRu: z.string(),
    })
    .optional(),
});
export type Sentence = z.infer<typeof Sentence>;

export const MatchPairs = Base.extend({
  type: z.literal('match_pairs'),
  pairs: z.array(z.object({ sk: z.string(), ru: z.string() })).length(5),
});

export const MultipleChoice = Base.extend({
  type: z.literal('multiple_choice'),
  /** Language of the prompt; the options are in the other language. */
  promptLang: z.enum(['sk', 'ru']),
  prompt: z.string(),
  options: z.array(z.string()).min(3).max(4),
  answer: z.string(),
});

export const ListenType = Base.extend({
  type: z.literal('listen_type'),
  /** Text that is voiced; the learner types it. */
  sk: z.string(),
  ru: z.string(),
  acceptedAnswers: z.array(z.string()).min(1),
});

export const TranslateRuSk = Base.extend({
  type: z.literal('translate_ru_sk'),
  prompt: z.string(),
  acceptedAnswers: z.array(z.string()).min(1),
});

export const TranslateSkRu = Base.extend({
  type: z.literal('translate_sk_ru'),
  prompt: z.string(),
  acceptedAnswers: z.array(z.string()).min(1),
});

export const WordBank = Base.extend({
  type: z.literal('word_bank'),
  /** Russian sentence to build in Slovak. */
  prompt: z.string(),
  /** Tiles of the main answer, in order. */
  answer: z.array(z.string()).min(1),
  /** Other correct orders, as full sentences. */
  acceptedAnswers: z.array(z.string()).min(1),
  distractors: z.array(z.string()).min(2).max(4),
});

export const FillGap = Base.extend({
  type: z.literal('fill_gap'),
  before: z.string(),
  after: z.string(),
  /** Dictionary form shown as the hint. */
  hint: z.string(),
  ru: z.string(),
  acceptedAnswers: z.array(z.string()).min(1),
  /** Real forms of the same word that are wrong here. */
  wrongForms: z.array(z.string()),
  noteRu: z.string(),
});

export const Exercise = z.discriminatedUnion('type', [
  MatchPairs,
  MultipleChoice,
  ListenType,
  TranslateRuSk,
  TranslateSkRu,
  WordBank,
  FillGap,
]);
export type Exercise = z.infer<typeof Exercise>;
export type ExerciseType = Exercise['type'];

export const LessonExercises = z.object({
  lessonId: z.string(),
  builtAt: z.string().datetime(),
  /** Model that wrote the sentences, or null if the lesson has none. */
  sentenceModel: z.string().nullable(),
  exercises: z.array(Exercise).min(15).max(25),
});
export type LessonExercises = z.infer<typeof LessonExercises>;
