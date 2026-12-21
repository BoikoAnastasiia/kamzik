import { useCallback, useEffect, useState } from 'react';
import type { Exercise } from '@sk/shared';
import { useProgress } from '../store';
import { evaluate, isTyping, type Answer, type Feedback as FB } from './evaluate';
import { Feedback } from './Feedback';
import { MatchPairs } from './exercises/MatchPairs';
import { MultipleChoice } from './exercises/MultipleChoice';
import { FillGap, ListenType, TranslateRuSk, TranslateSkRu } from './exercises/Typing';
import { WordBank, wordBankWords } from './exercises/WordBank';

export interface SessionStats {
  total: number;
  mistakes: number;
}

const lessonOf = (ex: Exercise) => ex.id.split(':')[0];

/** "Мой ответ тоже верный" is for other correct wordings: not for accent
 * mistakes, and not for a gap answer that is one of the known wrong forms. */
function canClaim(ex: Exercise, fb: FB): boolean {
  if (fb.verdict !== 'wrong' || !fb.typed || !isTyping(ex)) return false;
  if (ex.type === 'fill_gap') {
    const t = fb.typed.trim().toLowerCase();
    return !ex.wrongForms.some((f) => f.toLowerCase() === t);
  }
  return true;
}

/**
 * Plays a list of exercises. A missed exercise goes to the end of the queue
 * and comes back until it is answered right.
 */
export function LessonPlayer({
  exercises,
  onFinish,
  onExit,
}: {
  exercises: Exercise[];
  onFinish: (s: SessionStats) => void;
  onExit: () => void;
}) {
  const [queue, setQueue] = useState(exercises);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [fb, setFb] = useState<FB | null>(null);
  const [mistakes, setMistakes] = useState<Set<string>>(new Set());
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const extraAnswers = useProgress((s) => s.extraAnswers);
  const recordWords = useProgress((s) => s.recordWords);
  const addExtraAnswer = useProgress((s) => s.addExtraAnswer);

  const ex = queue[0];
  const done = exercises.length - queue.length;

  const check = useCallback(() => {
    if (!ex || answer === null || fb) return;
    const a = ex.type === 'word_bank' ? wordBankWords(ex, answer as string[]) : answer;
    const result = evaluate(ex, a, extraAnswers[ex.id]);
    setFb(result);
    const right = result.verdict === 'correct';
    if (!seen.has(ex.id)) {
      setSeen(new Set(seen).add(ex.id));
      if (ex.words.length) recordWords(ex.words, lessonOf(ex), right);
    }
    if (!right) setMistakes(new Set(mistakes).add(ex.id));
  }, [ex, answer, fb, extraAnswers, seen, mistakes, recordWords]);

  const next = useCallback(() => {
    if (!fb) return;
    const rest = queue.slice(1);
    const q = fb.verdict === 'correct' ? rest : [...rest, ex];
    setFb(null);
    setAnswer(null);
    if (q.length === 0) onFinish({ total: exercises.length, mistakes: mistakes.size });
    else setQueue(q);
  }, [fb, queue, ex, exercises.length, mistakes, onFinish]);

  const mineIsRight = () => {
    if (!fb?.typed) return;
    addExtraAnswer(ex.id, fb.typed);
    const m = new Set(mistakes);
    m.delete(ex.id);
    setMistakes(m);
    if (ex.words.length) recordWords(ex.words, lessonOf(ex), true);
    setFb({ verdict: 'correct', note: 'Ответ добавлен в список правильных.' });
  };

  // Match pairs checks itself once every pair is found.
  useEffect(() => {
    if (answer === 'matched' && !fb) check();
  }, [answer, fb, check]);

  // Enter checks, then continues.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey) return;
      e.preventDefault();
      if (fb) next();
      else check();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [fb, next, check]);

  if (!ex) return null;
  const props = { checked: fb !== null, answer, onChange: setAnswer };

  return (
    <div className="flex h-full flex-col">
      <header className="mx-auto flex w-full max-w-xl items-center gap-4 px-4 pt-4">
        <button
          type="button"
          onClick={() => (done === 0 || confirm('Выйти из урока? Прогресс урока не сохранится.')) && onExit()}
          className="text-3xl leading-none text-slate-400 hover:text-slate-600"
          aria-label="Выйти"
        >
          ×
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${(done / exercises.length) * 100}%` }} />
        </div>
      </header>

      <main key={`${ex.id}-${queue.length}`} className="mx-auto w-full max-w-xl flex-1 overflow-y-auto px-4 py-6">
        {mistakes.has(ex.id) && !fb && <p className="mb-3 text-sm font-bold uppercase text-amber-600">↻ Ещё раз</p>}
        {ex.type === 'multiple_choice' && <MultipleChoice ex={ex} {...props} />}
        {ex.type === 'match_pairs' && <MatchPairs ex={ex} {...props} />}
        {ex.type === 'translate_ru_sk' && <TranslateRuSk ex={ex} {...props} />}
        {ex.type === 'translate_sk_ru' && <TranslateSkRu ex={ex} {...props} />}
        {ex.type === 'listen_type' && <ListenType ex={ex} {...props} />}
        {ex.type === 'fill_gap' && <FillGap ex={ex} {...props} />}
        {ex.type === 'word_bank' && <WordBank ex={ex} {...props} />}
      </main>

      <footer className="border-t-2 border-slate-100">
        {fb ? (
          <Feedback fb={fb} onContinue={next} onMineIsRight={canClaim(ex, fb) ? mineIsRight : undefined} />
        ) : (
          <div className="mx-auto flex max-w-xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            {ex.type !== 'match_pairs' && (
              <button
                type="button"
                disabled={answer === null}
                onClick={check}
                className="btn w-full border-brand-dark bg-brand text-white"
              >
                Проверить
              </button>
            )}
          </div>
        )}
      </footer>
    </div>
  );
}
