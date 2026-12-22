// Turns a learner's answer into feedback, using the shared answer checker.
import { checkAnswer, stripAccents, words, type DiffPart, type Exercise } from '@sk/shared';

export type Answer = string | string[] | 'matched';

export interface Feedback {
  /** accents = right words, wrong accent marks: counts as a mistake. */
  verdict: 'correct' | 'accents' | 'wrong';
  /** The answer to show when not correct. */
  correctText?: string;
  diff?: DiffPart[];
  /** Grammar note for gap exercises. */
  note?: string;
  /** Accepted although the accents were wrong (second accent slip on this exercise). */
  lenient?: boolean;
  /** Typed answers can be added with "Мой ответ тоже верный". */
  typed?: string;
}

/** Answers the learner types (the "my answer is also correct" button applies). */
export const isTyping = (ex: Exercise) =>
  ex.type === 'translate_ru_sk' || ex.type === 'translate_sk_ru' || ex.type === 'listen_type' || ex.type === 'fill_gap';

// Short rules for the small words learners drop or add: reflexive sa / si.
const SMALL_WORD_RULES: Record<string, { missing: string; extra: string }> = {
  sa: {
    missing:
      'sa — часть глагола, как «-ся»: kúpať sa — купаться, učiť sa — учиться. Без sa смысл другой: kúpať — купать кого-то. ' +
      'Sa не приклеивается к глаголу, а обычно стоит вторым в предложении: Deti sa kúpali.',
    extra: 'Здесь глагол без sa: действие направлено не на себя. Сравните: umývam auto — мою машину, umývam sa — моюсь.',
  },
  si: {
    missing:
      'si бывает двух видов. «Себе»: dať si kávu — взять себе кофе, kúpiť si — купить себе. ' +
      'Или «ты есть»: ty si bol — ты был, kde si? — где ты? В обоих случаях si обычно стоит вторым в предложении.',
    extra: 'Здесь si не нужно: действие не «себе», и это не «ты есть».',
  },
};

/** Rules for sa / si that the learner left out or added. */
function smallWordNotes(diff: DiffPart[] | undefined): string[] {
  if (!diff) return [];
  const out: string[] = [];
  for (const p of diff) {
    const missing = p.kind === 'missing' ? p.expected : p.kind === 'wrong' ? p.expected : undefined;
    const extra = p.kind === 'extra' ? p.got : p.kind === 'wrong' ? p.got : undefined;
    const m = missing && SMALL_WORD_RULES[missing.toLowerCase()];
    const e = extra && SMALL_WORD_RULES[extra.toLowerCase()];
    if (m) out.push(m.missing);
    else if (e) out.push(e.extra);
  }
  return [...new Set(out)];
}
const joinNotes = (...notes: (string | undefined)[]) => [...new Set(notes.filter(Boolean))].join('\n') || undefined;

export function evaluate(ex: Exercise, answer: Answer, extra: string[] = []): Feedback {
  switch (ex.type) {
    case 'match_pairs':
      return { verdict: 'correct' };
    case 'multiple_choice': {
      const note = ex.answerRu ? `${ex.answer} — ${ex.answerRu}` : undefined;
      return answer === ex.answer ? { verdict: 'correct', note } : { verdict: 'wrong', correctText: ex.answer, note };
    }
    case 'listen_question':
      return answer === ex.answer
        ? { verdict: 'correct', note: ex.noteRu }
        : { verdict: 'wrong', correctText: ex.answer, note: ex.noteRu };
    case 'word_bank': {
      const typed = (answer as string[]).join(' ');
      // Accepted sentences first, so the answer shown keeps its capital and full stop.
      const r = checkAnswer(typed, [...ex.acceptedAnswers, ex.answer.join(' ')]);
      if (r.verdict === 'correct') return { verdict: 'correct' };
      // Why each wrong tile is wrong (accent rule, case ending...).
      const right = new Set(words(r.matched));
      const notes = [...new Set(words(typed).filter((w) => !right.has(w)).map((w) => ex.notes[w]).filter(Boolean))];
      return { verdict: r.verdict, correctText: r.matched, diff: r.diff, note: joinNotes(...notes, ...smallWordNotes(r.diff)) };
    }
    case 'gap_choice':
    case 'spell_choice': {
      const picked = answer as string;
      const full = ex.type === 'gap_choice' ? `${ex.before}${ex.answer}${ex.after}` : ex.answer;
      if (picked === ex.answer) return { verdict: 'correct', note: ex.type === 'gap_choice' ? ex.noteRu : undefined };
      const accents = stripAccents(picked).toLowerCase() === stripAccents(ex.answer).toLowerCase();
      const note = ex.notes[picked.toLowerCase()] ?? (ex.type === 'gap_choice' ? ex.noteRu : undefined);
      return { verdict: accents ? 'accents' : 'wrong', correctText: full, note };
    }
    default: {
      const typed = answer as string;
      const r = checkAnswer(typed, [...ex.acceptedAnswers, ...extra]);
      const note = ex.type === 'fill_gap' ? ex.noteRu : undefined;
      if (r.verdict === 'correct') return { verdict: 'correct', note, ...(r.reordered ? { correctText: r.matched } : {}) };
      return { verdict: r.verdict, correctText: r.matched, diff: r.diff, note: joinNotes(note, ...smallWordNotes(r.diff)), typed };
    }
  }
}
