// Turns a learner's answer into feedback, using the shared answer checker.
import { checkAnswer, type DiffPart, type Exercise } from '@sk/shared';

export type Answer = string | string[] | 'matched';

export interface Feedback {
  /** accents = right words, wrong accent marks: counts as a mistake. */
  verdict: 'correct' | 'accents' | 'wrong';
  /** The answer to show when not correct. */
  correctText?: string;
  diff?: DiffPart[];
  /** Grammar note for gap exercises. */
  note?: string;
  /** Typed answers can be added with "Мой ответ тоже верный". */
  typed?: string;
}

/** Answers the learner types (the "my answer is also correct" button applies). */
export const isTyping = (ex: Exercise) =>
  ex.type === 'translate_ru_sk' || ex.type === 'translate_sk_ru' || ex.type === 'listen_type' || ex.type === 'fill_gap';

export function evaluate(ex: Exercise, answer: Answer, extra: string[] = []): Feedback {
  switch (ex.type) {
    case 'match_pairs':
      return { verdict: 'correct' };
    case 'multiple_choice':
      return answer === ex.answer ? { verdict: 'correct' } : { verdict: 'wrong', correctText: ex.answer };
    case 'word_bank': {
      const typed = (answer as string[]).join(' ');
      const r = checkAnswer(typed, [ex.answer.join(' '), ...ex.acceptedAnswers]);
      return r.verdict === 'correct' ? { verdict: 'correct' } : { verdict: 'wrong', correctText: r.matched, diff: r.diff };
    }
    default: {
      const typed = answer as string;
      const r = checkAnswer(typed, [...ex.acceptedAnswers, ...extra]);
      const note = ex.type === 'fill_gap' ? ex.noteRu : undefined;
      if (r.verdict === 'correct') return { verdict: 'correct', note, ...(r.reordered ? { correctText: r.matched } : {}) };
      return { verdict: r.verdict, correctText: r.matched, diff: r.diff, note, typed };
    }
  }
}
