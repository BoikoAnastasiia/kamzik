import { useCallback, useEffect, useRef, useState } from 'react';
import type { DialogLine } from '@sk/shared';
import { lastPlayedLine, lineAudioUrl, playLine, playLines, speak, stopAudio, useSounding } from '../../speech';
import { Options } from './Choice';
import { Middle, Title, exerciseCls, type ExerciseProps } from './types';
import { Icon } from '../../components/Icon';
import { LettersScene } from '../../components/LettersScene';
import { Persona, type Action } from '../../components/Persona';

/** Chat bubbles of a dialog; the learner's own lines sit on the right. */
export function DialogLines({
  lines,
  me,
  playing = -1,
  showText = true,
  showRu = false,
  onLine,
  faces = false,
}: {
  lines: DialogLine[];
  me?: string;
  playing?: number;
  showText?: boolean;
  showRu?: boolean;
  /** Tap on a line; by default it just plays that line. */
  onLine?: (i: number) => void;
  /** The speakers' faces next to their lines. */
  faces?: boolean;
}) {
  const sound = useSounding();
  // The one whose line is heard talks, everybody else listens.
  const talking = lines.findIndex((l) => l.sk === sound?.text);
  const action = (i: number): Action | undefined =>
    !sound ? undefined : i === talking ? 'talk' : lines[i].who === lines[talking]?.who ? undefined : 'nod';
  return (
    <div className="mb-3 grid gap-2 sm:mb-6 sm:gap-3">
      {lines.map((l, i) => {
        const mine = l.who === me;
        return (
          <div key={i} className={`flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
            {faces && <Persona who={l.who} action={action(i)} left={mine} />}
            <div className={`flex min-w-0 flex-1 flex-col ${mine ? 'items-end' : 'items-start'}`}>
            <span className="px-1 text-xs sm:mb-1 font-bold uppercase text-slate-400">{l.who}</span>
            <button
              type="button"
              onClick={() => (onLine ? onLine(i) : playLine(l))}
              className={`${faces ? '' : 'max-w-[85%]'} rounded-2xl border-2 px-3 py-1.5 text-left text-base transition sm:px-4 sm:py-2 sm:text-lg ${
                playing === i ? 'border-sky-400 bg-sky-50' : mine ? 'border-green-200 bg-green-50' : 'border-slate-200 bg-surface'
              }`}
              title="Прослушать"
            >
              <Icon name="speaker" size={20} className="mr-2 text-sky-500" />
              {showText ? <span lang="sk">{l.sk}</span> : <span className="text-slate-400">• • •</span>}
              {showRu && <span className="mt-1 block text-sm text-slate-500">{l.ru}</span>}
            </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Plays the context once when the exercise opens. Lines up to the one just heard
 * (the reply played after checking the previous step) are not played again. */
function useAutoplay(lines: DialogLine[]) {
  const [playing, setPlaying] = useState(-1);
  useEffect(() => {
    const heardUpTo = lines.map((l) => l.sk).lastIndexOf(lastPlayedLine());
    const rest = lines.slice(heardUpTo + 1);
    // A timer, so a mount that is undone at once (React's development double run) plays nothing.
    const t = setTimeout(() => void playLines(rest, (i) => setPlaying(i < 0 ? -1 : i + heardUpTo + 1)), 0);
    return () => {
      clearTimeout(t);
      stopAudio();
    };
  }, [lines]);
  return playing;
}

export function DialogContext({ lines, me, checked }: { lines: DialogLine[]; me?: string; checked: boolean }) {
  const playing = useAutoplay(lines);
  return <DialogLines faces lines={lines} me={me} playing={playing} showRu={checked} />;
}

/** The learner's side of the talk: listens to the others, says the reply once it is checked. */
export function MyFace({ who, reply, lines }: { who: string; reply: string; lines: DialogLine[] }) {
  const sound = useSounding();
  const own = lines.some((l) => l.who === who && l.sk === sound?.text);
  return <Persona left who={who} action={!sound || own ? undefined : sound.text === reply ? 'talk' : 'nod'} />;
}

// Parts already heard in this session: the next question of the same part does not replay it.
const heard = new Set<string>();

type PlayerState = 'idle' | 'playing' | 'paused' | 'done';

/**
 * Plays a scene part line by line, with pause and resume. Tapping a line plays from it.
 * Uses its own audio element, so pausing keeps the place inside the line.
 */
function useScenePlayer(lines: DialogLine[]) {
  const [line, setLine] = useState(-1);
  const [state, setState] = useState<PlayerState>('idle');
  const audio = useRef<HTMLAudioElement | null>(null);
  const run = useRef(0);
  // Resolves the line that is waiting to end, so a stopped run never hangs.
  const release = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    run.current++;
    audio.current?.pause();
    audio.current = null;
    release.current?.();
    release.current = null;
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }, []);

  const playFrom = useCallback(
    async (from: number) => {
      stopAudio();
      stop();
      const id = run.current;
      setState('playing');
      for (let i = from; i < lines.length; i++) {
        if (id !== run.current) return;
        setLine(i);
        const url = lineAudioUrl(lines[i]);
        if (url) {
          const ok = await new Promise<boolean>((resolve) => {
            const a = new Audio(url);
            audio.current = a;
            release.current = () => resolve(true);
            a.onended = () => resolve(true);
            a.onerror = () => resolve(true);
            // The browser may refuse to play before the user has tapped anything.
            a.play().catch(() => resolve(false));
          });
          if (!ok) {
            if (id === run.current) {
              setLine(-1);
              setState('idle');
            }
            return;
          }
        } else {
          speak(lines[i].sk);
          await new Promise((r) => setTimeout(r, 400 + lines[i].sk.length * 70));
        }
        await new Promise((r) => setTimeout(r, 350));
      }
      if (id === run.current) {
        setLine(-1);
        setState('done');
      }
    },
    [lines, stop],
  );

  const pause = () => {
    audio.current?.pause();
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.pause();
    setState('paused');
  };
  const resume = () => {
    setState('playing');
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.resume();
    if (audio.current) void audio.current.play();
  };

  useEffect(() => stop, [stop]);
  return { line, state, playFrom, pause, resume };
}

export function ListenQuestion({ ex, checked, answer, onChange }: ExerciseProps<'listen_question'>) {
  const key = `${ex.id.split(':')[0]}:${ex.part}`;
  const [showText, setShowText] = useState(false);
  const [firstOfScene] = useState(() => ex.part === 1 && !heard.has(key));
  const p = useScenePlayer(ex.lines);

  // Plays the part once on opening. A timer, so a mount that is undone at once
  // (React's development double run) does not use up the autoplay.
  useEffect(() => {
    if (heard.has(key)) return;
    const t = setTimeout(() => {
      heard.add(key);
      void p.playFrom(0);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const main =
    p.state === 'playing'
      ? { icon: 'pause' as const, label: 'Пауза', act: p.pause }
      : p.state === 'paused'
        ? { icon: 'play' as const, label: 'Продолжить', act: p.resume }
        : { icon: 'play' as const, label: p.state === 'done' ? 'Слушать ещё раз' : 'Слушать', act: () => void p.playFrom(0) };
  // How far the part has played: finished lines, plus the current one while it plays.
  const filled = p.state === 'done' ? ex.lines.length : p.line;

  return (
    <div className={exerciseCls}>
      {/* The scene plays in pieces, each followed by its questions. Learners found any label
          for that ("part N of M", "new / same piece") confusing, so only the very first
          question says how it works; the player always plays the piece the question is about. */}
      {firstOfScene && (
        <p className="mb-2 text-sm text-slate-500">Сценка идёт кусочками: послушайте кусочек и ответьте на вопросы о нём.</p>
      )}
      <Title>{ex.question}</Title>

      <div className="mb-4 rounded-2xl border-2 border-slate-200 p-3 sm:mb-6 sm:p-4">
        <LettersScene playing={p.state === 'playing'} />
        <div className="flex items-center gap-3">
          <button type="button" onClick={main.act} className="btn min-w-44 border-sky-600 bg-sky-500 text-white">
            <Icon name={main.icon} size={22} className="mr-2" /> {main.label}
          </button>
          {(p.state === 'playing' || p.state === 'paused') && (
            <button
              type="button"
              onClick={() => void p.playFrom(0)}
              className="grid h-12 w-12 place-items-center rounded-2xl border-2 border-slate-200 text-slate-500 hover:bg-slate-50"
              aria-label="Сначала"
              title="Сначала"
            >
              <Icon name="restart" size={22} />
            </button>
          )}
          <button type="button" onClick={() => setShowText(!showText)} className="ml-auto text-sm font-bold text-slate-400 underline">
            {showText ? 'Скрыть текст' : checked ? 'Показать текст и перевод' : 'Показать текст'}
          </button>
        </div>
        <div className="mt-4 flex gap-1" aria-hidden>
          {ex.lines.map((_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-full transition-colors ${
                i < filled ? 'bg-sky-500' : i === p.line ? (p.state === 'paused' ? 'bg-sky-300' : 'animate-pulse bg-sky-400') : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* The text opens only on request, also after checking (then with the translation). */}
      {showText && (
        <DialogLines lines={ex.lines} playing={p.line} showRu={checked} onLine={(i) => void p.playFrom(i)} />
      )}
      <Middle>
        <Options options={ex.options} right={ex.answer} checked={checked} answer={answer} onChange={onChange} lang="ru" />
      </Middle>
    </div>
  );
}
