import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Exercise } from '@sk/shared';
import { worksAlone } from '../mistakes';
import { useProgress } from '../store';
import { playSound } from '../sounds';
import { evaluate, isTyping, type Answer, type Feedback as FB } from './evaluate';
import { Feedback } from './Feedback';
import { MatchPairs } from './exercises/MatchPairs';
import { MultipleChoice } from './exercises/MultipleChoice';
import { FillGap, ListenType, TranslateRuSk, TranslateSkRu } from './exercises/Typing';
import { WordBank, wordBankTiles, wordBankWords } from './exercises/WordBank';
import { GapChoice, SpellChoice } from './exercises/Choice';
import { ListenQuestion } from './exercises/Dialog';
import { Icon } from '../components/Icon';
import { needsListening, pauseListening, withoutListening } from './listening';
import { clearSession, loadSession, saveSession } from './session';
import { dropSpareHoles, isHole, isTwin, keepRight, requeue } from './retry';
import { useScreenHeight } from './useScreenHeight';
import { ScrollHint } from './ScrollHint';
import { LeaveSheet } from './LeaveSheet';
import { MascotCue } from '../components/mascotActs';

export interface SessionStats {
  total: number;
  mistakes: number;
}

const lessonOf = (ex: Exercise) => ex.id.split(':')[0];

/** A step of a dialog (answer for one speaker) or of a scene (question about a piece): part of a running conversation. */
const isDialogStep = (ex: Exercise) =>
  (ex.type === 'word_bank' && ex.mode === 'dialog') || (ex.type === 'multiple_choice' && !!ex.context) || ex.type === 'listen_question';

/** Kamzík stands in the task itself and reacts to the answer there, so the feedback needs no second one. */
const hasMascot = (ex: Exercise) =>
  ex.type === 'translate_ru_sk' || ex.type === 'translate_sk_ru' || ex.type === 'gap_choice' || ex.type === 'spell_choice' ||
  (ex.type === 'word_bank' && ex.mode !== 'dialog');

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
 * and comes back until it is answered right. A page reload goes on from the same step.
 */
export function LessonPlayer({
  sessionId,
  exercises,
  onFinish,
  onExit,
}: {
  /** Lesson id, "practice" or "mistakes": what a reload resumes. */
  sessionId: string;
  exercises: Exercise[];
  onFinish: (s: SessionStats) => void;
  onExit: () => void;
}) {
  const [saved] = useState(() => loadSession(sessionId));
  const [total] = useState(() => saved?.total ?? withoutListening(exercises).length);
  const [queue, setQueue] = useState(() => saved?.queue ?? withoutListening(exercises));
  // Counts shown steps, so a step asked again right away starts fresh.
  const [step, setStep] = useState(saved?.step ?? 0);
  const [answer, setAnswer] = useState<Answer | null>(() => {
    const start = saved && saved.kept?.[saved.queue[0].id];
    // A lesson saved with a spare empty place (an old bug) could not be checked.
    return start && Array.isArray(saved.answer) ? dropSpareHoles(saved.answer, start.length) : (saved?.answer ?? null);
  });
  const [fb, setFb] = useState<FB | null>(saved?.fb ?? null);
  const [mistakes, setMistakes] = useState<Set<string>>(new Set(saved?.mistakes));
  const [seen, setSeen] = useState<Set<string>>(new Set(saved?.seen));
  // Exercises already missed once only because of accents: the next accent slip counts.
  const [accentSlips, setAccentSlips] = useState<Set<string>>(new Set(saved?.accentSlips));
  // A missed tile exercise comes back with the right words already in place.
  const [kept, setKept] = useState<Record<string, string[]>>(saved?.kept ?? {});
  const screen = useRef<HTMLDivElement>(null);
  useScreenHeight(screen);
  const main = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  // How much of the exercise the feedback covers: room to scroll it out from under.
  const [covered, setCovered] = useState(0);
  // Finished or left: nothing more to save.
  const over = useRef(false);
  const extraAnswers = useProgress((s) => s.extraAnswers);
  const recordWords = useProgress((s) => s.recordWords);
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const addExtraAnswer = useProgress((s) => s.addExtraAnswer);

  const ex = queue[0];
  const done = total - queue.filter((e) => !isTwin(e)).length;

  useEffect(() => {
    if (over.current) return;
    saveSession({
      id: sessionId, total, queue, step, answer, fb,
      mistakes: [...mistakes], seen: [...seen], accentSlips: [...accentSlips], kept,
    });
  }, [sessionId, total, queue, step, answer, fb, mistakes, seen, accentSlips, kept]);

  // The feedback slides over the exercise, so nothing moves on "Проверить". Only when it
  // hides the learner's answer, the exercise scrolls up to show it.
  useLayoutEffect(() => {
    setCovered(fb && sheet.current && footer.current ? Math.max(0, sheet.current.offsetHeight - footer.current.offsetHeight) : 0);
  }, [fb]);
  useEffect(() => {
    const el = main.current;
    const mine = el?.querySelector('[data-answer]');
    if (!covered || !el || !mine) return;
    const hidden = mine.getBoundingClientRect().bottom + 12 - (el.getBoundingClientRect().bottom - covered);
    if (hidden > 0) el.scrollBy({ top: hidden, behavior: 'smooth' });
  }, [covered]);

  const end = useCallback(() => {
    over.current = true;
    clearSession();
  }, []);
  const finish = useCallback(() => {
    end();
    onFinish({ total, mistakes: mistakes.size });
  }, [end, onFinish, total, mistakes]);
  const [leaving, setLeaving] = useState(false);
  const leave = () => {
    end();
    onExit();
  };
  // Nothing done yet, nothing to lose: no question.
  const exit = () => (done > 0 ? setLeaving(true) : leave());

  // Every empty place must be filled (or removed) first.
  const ready = answer !== null && !(ex?.type === 'word_bank' && (answer as string[]).some(isHole));

  const check = useCallback(() => {
    if (!ex || answer === null || !ready || fb) return;
    const a = ex.type === 'word_bank' ? wordBankWords(ex, answer as string[]) : answer;
    let result = evaluate(ex, a, extraAnswers[ex.id]);
    if (result.verdict === 'accents') {
      if (accentSlips.has(ex.id)) result = { ...result, verdict: 'correct', lenient: true };
      else setAccentSlips(new Set(accentSlips).add(ex.id));
    }
    setFb(result);
    playSound(result.verdict === 'accents' ? 'almost' : result.verdict);
    const right = result.verdict === 'correct';
    if (!seen.has(ex.id)) {
      setSeen(new Set(seen).add(ex.id));
      if (ex.words.length) recordWords(ex.words, lessonOf(ex), right);
      if (worksAlone(ex) && !isTwin(ex)) recordAnswer(ex.id, right);
    }
    // The phrase it repeats is already counted.
    if (!right && !isTwin(ex)) setMistakes(new Set(mistakes).add(ex.id));
  }, [ex, answer, ready, fb, extraAnswers, seen, mistakes, recordWords, recordAnswer, accentSlips]);

  const next = useCallback(() => {
    if (!fb) return;
    const rest = queue.slice(1);
    // A missed step goes to the end of the queue; a missed dialog step is asked again
    // right away, so the conversation goes on only once it is answered. Both count as mistakes.
    const q = fb.verdict === 'correct' ? rest : isDialogStep(ex) ? [ex, ...rest] : requeue(queue);
    let nextKept = kept;
    if (fb.verdict !== 'correct' && ex.type === 'word_bank') {
      const { [ex.id]: _, ...others } = kept;
      const start = keepRight(wordBankTiles(ex), answer as string[], [...ex.acceptedAnswers, ...(extraAnswers[ex.id] ?? [])]);
      nextKept = start ? { ...others, [ex.id]: start } : others;
      setKept(nextKept);
    }
    setFb(null);
    setAnswer((q[0] && nextKept[q[0].id]) ?? null);
    setStep((n) => n + 1);
    if (q.length === 0) finish();
    else setQueue(q);
  }, [fb, queue, ex, answer, kept, extraAnswers, finish]);

  // "Не могу слушать": skip this and every other listening exercise, and keep them away for 15 minutes.
  const cantListen = () => {
    pauseListening();
    const q = queue.filter((e) => !needsListening(e));
    setAnswer((q[0] && kept[q[0].id]) ?? null);
    // Nothing but listening, and nothing answered: that is not a finished session.
    if (q.length === 0) (seen.size === 0 ? leave : finish)();
    else setQueue(q);
  };

  const mineIsRight = () => {
    if (!fb?.typed) return;
    playSound('correct');
    addExtraAnswer(ex.id, fb.typed);
    const m = new Set(mistakes);
    m.delete(ex.id);
    setMistakes(m);
    if (ex.words.length) recordWords(ex.words, lessonOf(ex), true);
    recordAnswer(ex.id, true);
    setFb({ verdict: 'correct', note: 'Ответ добавлен в список правильных.' });
  };

  // Match pairs checks itself once every pair is found.
  useEffect(() => {
    if (answer === 'matched' && !fb) check();
  }, [answer, fb, check]);

  // Enter checks, then continues. Not under the "leave?" question, which has its own buttons.
  useEffect(() => {
    if (leaving) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey) return;
      e.preventDefault();
      if (fb) next();
      else check();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [fb, next, check, leaving]);

  if (!ex) return null;
  const props = { checked: fb !== null, answer, onChange: setAnswer };

  return (
    // Fixed to the top of the screen; the height follows the visible window (useScreenHeight).
    <div ref={screen} className="fixed inset-x-0 top-0 flex h-dvh flex-col bg-surface">
      <header className="mx-auto flex w-full max-w-5xl items-center gap-4 px-4 pt-3 sm:px-10 sm:pt-12">
        <button
          type="button"
          onClick={exit}
          className="text-3xl leading-none text-slate-400 hover:text-slate-600"
          aria-label="Выйти"
        >
          ×
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${(done / total) * 100}%` }} />
        </div>
      </header>

      <div className="relative min-h-0 w-full flex-1">
      <main ref={main} key={`${ex.id}-${step}`} className="h-full w-full overflow-y-auto overscroll-contain">
        {/* On phones the task is at the top and the answers are centred below it (Middle in exercises/types). */}
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-4 py-4 sm:justify-center sm:px-6 sm:py-12">
        {mistakes.has(ex.id) && !fb && <p className="mb-3 flex items-center gap-1.5 text-sm font-bold uppercase text-amber-600"><Icon name="repeat" size={18} /> Ещё раз</p>}
        <MascotCue value={fb ? (fb.verdict === 'correct' ? 'yes' : 'oops') : undefined}>
        {ex.type === 'multiple_choice' && <MultipleChoice ex={ex} {...props} />}
        {ex.type === 'match_pairs' && <MatchPairs ex={ex} {...props} />}
        {ex.type === 'translate_ru_sk' && <TranslateRuSk ex={ex} {...props} />}
        {ex.type === 'translate_sk_ru' && <TranslateSkRu ex={ex} {...props} />}
        {ex.type === 'listen_type' && <ListenType ex={ex} {...props} />}
        {ex.type === 'fill_gap' && <FillGap ex={ex} {...props} />}
        {ex.type === 'word_bank' && <WordBank ex={ex} {...props} retry={kept[ex.id]?.length ?? 0} />}
        {ex.type === 'gap_choice' && <GapChoice ex={ex} {...props} />}
        {ex.type === 'spell_choice' && <SpellChoice ex={ex} {...props} />}
        {ex.type === 'listen_question' && <ListenQuestion ex={ex} {...props} />}
        </MascotCue>
        </div>
        {covered > 0 && <div style={{ height: covered }} />}
      </main>
      {!fb && <ScrollHint key={`hint-${step}`} target={main} />}
      </div>

      <footer ref={footer} className="border-t-2 border-slate-100">
        {fb && (
          <div ref={sheet} className="absolute inset-x-0 bottom-0 z-10">
            <Feedback fb={fb} mascot={!hasMascot(ex)} onContinue={next} onMineIsRight={canClaim(ex, fb) ? mineIsRight : undefined} />
          </div>
        )}
          <div className={`${fb ? 'invisible' : ''} mx-auto flex max-w-5xl flex-col-reverse gap-1 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:items-center sm:px-10 sm:py-8`}>
            {needsListening(ex) && (
              <button type="button" onClick={cantListen} className="py-2 text-sm font-bold uppercase tracking-wide text-slate-500 sm:btn sm:border-slate-200 sm:bg-surface sm:text-base">
                Не могу слушать
              </button>
            )}
            {ex.type !== 'match_pairs' && (
              <button
                type="button"
                disabled={!ready}
                onClick={check}
                className="btn w-full border-brand-dark bg-brand text-white sm:ml-auto sm:w-auto sm:min-w-48"
              >
                Проверить
              </button>
            )}
          </div>
      </footer>
      {leaving && <LeaveSheet done={done} total={total} onStay={() => setLeaving(false)} onLeave={leave} />}
    </div>
  );
}
