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

/** One line of a dialog, voiced from the scene audio (file name in /audio). */
export const DialogLine = z.object({
  /** Speaker's name, e.g. "Томаш". */
  who: z.string(),
  sk: z.string(),
  ru: z.string(),
  /** MP3 file in /audio; without it the browser voice reads `sk`. */
  audio: z.string().optional(),
});
export type DialogLine = z.infer<typeof DialogLine>;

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
  /** Dialog before the question: "what does Lenka answer?". */
  context: z.array(DialogLine).optional(),
  /** Translation of the right option, shown after checking. */
  answerRu: z.string().optional(),
  me: z.string().optional(),
  audio: z.string().optional(),
});

/** Listen to part of a scene, then answer a question about it. */
export const ListenQuestion = Base.extend({
  type: z.literal('listen_question'),
  /** 1-based part number and how many parts the scene has. */
  part: z.number().int().positive(),
  parts: z.number().int().positive(),
  lines: z.array(DialogLine).min(1),
  question: z.string(),
  options: z.array(z.string()).min(2).max(4),
  answer: z.string(),
  /** Shown after checking: the line that holds the answer. */
  noteRu: z.string().optional(),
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

/** Why a wrong tile or option is wrong, keyed by the word in lowercase:
 * an accent rule ("ia is a diphthong: no mark") or a grammar note. */
const Notes = z.record(z.string(), z.string()).default({});

export const WordBank = Base.extend({
  type: z.literal('word_bank'),
  /** ru_sk: Russian prompt, Slovak tiles. sk_ru: Slovak prompt, Russian tiles.
   * listen: the Slovak sentence is only voiced, Slovak tiles. */
  mode: z.enum(['ru_sk', 'sk_ru', 'listen', 'dialog']).default('ru_sk'),
  /** dialog: what was said before the learner's reply. */
  context: z.array(DialogLine).optional(),
  /** Speaker the learner plays in a dialog. */
  me: z.string().optional(),
  /** Recorded voice of the answer, played after checking. */
  audio: z.string().optional(),
  /** The sentence to translate (or, for listen, the sentence that is voiced). */
  prompt: z.string(),
  /** Translation shown after checking a listen exercise. */
  ru: z.string().optional(),
  /** Tiles of the main answer, in order. */
  answer: z.array(z.string()).min(1),
  /** Correct sentences, the main one first. */
  acceptedAnswers: z.array(z.string()).min(1),
  distractors: z.array(z.string()).min(2).max(8),
  notes: Notes,
});

/** A sentence with one blank and 2–4 forms to pick from. */
const GapChoiceOne = Base.extend({
  type: z.literal('gap_choice'),
  before: z.string(),
  after: z.string(),
  ru: z.string(),
  options: z.array(z.string()).min(2).max(4),
  answer: z.string(),
  /** Shown after checking: why this form. */
  noteRu: z.string(),
  notes: Notes,
});
export const GapChoice = GapChoiceOne.extend({
  /** A similar phrase with another word, asked soon after a mistake in this one. */
  twin: GapChoiceOne.optional(),
});

/** "How is it spelled?": the right spelling among look-alikes with wrong accents. */
const SpellChoiceOne = Base.extend({
  type: z.literal('spell_choice'),
  /** Heading; default "Как правильно пишется?". */
  title: z.string().optional(),
  /** Russian meaning. */
  prompt: z.string(),
  options: z.array(z.string()).min(2).max(4),
  answer: z.string(),
  notes: Notes,
});
export const SpellChoice = SpellChoiceOne.extend({
  /** See GapChoice. */
  twin: SpellChoiceOne.optional(),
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
  GapChoice,
  SpellChoice,
  ListenQuestion,
]);
export type Exercise = z.infer<typeof Exercise>;
export type ExerciseType = Exercise['type'];

export const LessonExercises = z.object({
  lessonId: z.string(),
  builtAt: z.string().datetime(),
  /** Model that wrote the sentences, or null if the lesson has none. */
  sentenceModel: z.string().nullable(),
  exercises: z.array(Exercise).min(6).max(25),
});
export type LessonExercises = z.infer<typeof LessonExercises>;
