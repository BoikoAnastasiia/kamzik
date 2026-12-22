import { useEffect, useState } from 'react';
import type { DialogLine } from '@sk/shared';
import { playLine, playLines, stopAudio } from '../../speech';
import { Options } from './Choice';
import { Title, type ExerciseProps } from './types';
import { Icon } from '../../components/Icon';

/** Chat bubbles of a dialog; the learner's own lines sit on the right. */
export function DialogLines({
  lines,
  me,
  playing = -1,
  showText = true,
  showRu = false,
}: {
  lines: DialogLine[];
  me?: string;
  playing?: number;
  showText?: boolean;
  showRu?: boolean;
}) {
  return (
    <div className="mb-6 grid gap-3">
      {lines.map((l, i) => {
        const mine = l.who === me;
        return (
          <div key={i} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
            <span className="mb-1 px-1 text-xs font-bold uppercase text-slate-400">{l.who}</span>
            <button
              type="button"
              onClick={() => playLine(l)}
              className={`max-w-[85%] rounded-2xl border-2 px-4 py-2 text-left text-lg transition ${
                playing === i ? 'border-sky-400 bg-sky-50' : mine ? 'border-green-200 bg-green-50' : 'border-slate-200 bg-white'
              }`}
              title="Прослушать"
            >
              <Icon name="speaker" size={20} className="mr-2 text-sky-500" />
              {showText ? <span lang="sk">{l.sk}</span> : <span className="text-slate-400">• • •</span>}
              {showRu && <span className="mt-1 block text-sm text-slate-500">{l.ru}</span>}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** Plays the context once when the exercise opens. */
function useAutoplay(lines: DialogLine[]) {
  const [playing, setPlaying] = useState(-1);
  useEffect(() => {
    void playLines(lines, setPlaying);
    return stopAudio;
  }, [lines]);
  return playing;
}

export function DialogContext({ lines, me, checked }: { lines: DialogLine[]; me?: string; checked: boolean }) {
  const playing = useAutoplay(lines);
  return <DialogLines lines={lines} me={me} playing={playing} showRu={checked} />;
}

// Parts already heard in this session: the next question of the same part does not replay it.
const heard = new Set<string>();

export function ListenQuestion({ ex, checked, answer, onChange }: ExerciseProps<'listen_question'>) {
  const key = `${ex.id.split(':')[0]}:${ex.part}`;
  const [playing, setPlaying] = useState(-1);
  const [showText, setShowText] = useState(false);
  const play = () => void playLines(ex.lines, setPlaying);

  useEffect(() => {
    if (!heard.has(key)) {
      heard.add(key);
      play();
    }
    return stopAudio;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div>
      <p className="mb-1 text-sm font-bold uppercase text-slate-400">
        Часть {ex.part} из {ex.parts}
      </p>
      <Title>{ex.question}</Title>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={play}
          className="btn border-sky-600 bg-sky-500 text-white"
        >
          <Icon name="speaker" size={22} className="mr-2" /> {playing >= 0 ? `Реплика ${playing + 1} из ${ex.lines.length}` : 'Слушать'}
        </button>
        {!checked && (
          <button type="button" onClick={() => setShowText(!showText)} className="text-sm font-bold text-slate-400 underline">
            {showText ? 'Скрыть текст' : 'Показать текст'}
          </button>
        )}
      </div>
      <Options options={ex.options} right={ex.answer} checked={checked} answer={answer} onChange={onChange} lang="ru" />
      {(showText || checked) && (
        <div className="mt-8">
          <DialogLines lines={ex.lines} playing={playing} showRu={checked} />
        </div>
      )}
    </div>
  );
}
