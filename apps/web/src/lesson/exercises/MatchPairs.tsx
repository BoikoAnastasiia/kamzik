import { useMemo, useState } from 'react';
import { shuffleSeeded } from '../../components/util';
import { speak } from '../../speech';
import { Middle, Title, exerciseCls, type ExerciseProps } from './types';

type Side = 'sk' | 'ru';

export function MatchPairs({ ex, onChange }: ExerciseProps<'match_pairs'>) {
  const left = useMemo(() => shuffleSeeded(ex.pairs, ex.id + 'L'), [ex]);
  const right = useMemo(() => shuffleSeeded(ex.pairs, ex.id + 'R'), [ex]);
  const [picked, setPicked] = useState<{ side: Side; i: number } | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [bad, setBad] = useState<string[]>([]);

  const pick = (side: Side, i: number) => {
    const pair = (side === 'sk' ? left : right)[i];
    if (side === 'sk') speak(pair.sk);
    if (!picked || picked.side === side) return setPicked({ side, i });
    const other = (picked.side === 'sk' ? left : right)[picked.i];
    setPicked(null);
    if (other.sk === pair.sk) {
      const next = new Set(done).add(pair.sk);
      setDone(next);
      if (next.size === ex.pairs.length) onChange('matched');
    } else {
      const keys = [`${side}${i}`, `${picked.side}${picked.i}`];
      setBad(keys);
      setTimeout(() => setBad([]), 500);
    }
  };

  const tile = (side: Side, i: number, text: string, key: string) => {
    const isDone = done.has(key);
    const isPicked = picked?.side === side && picked.i === i;
    const isBad = bad.includes(`${side}${i}`);
    return (
      <button
        key={`${side}${i}`}
        type="button"
        disabled={isDone}
        onClick={() => pick(side, i)}
        lang={side}
        className={`btn min-h-14 sm:min-h-16 min-w-0 px-2 normal-case tracking-normal text-base font-semibold [overflow-wrap:anywhere] hyphens-auto ${
          isDone
            ? 'border-slate-100 bg-slate-50 text-slate-300'
            : isBad
              ? 'animate-shake border-red-400 bg-red-50 text-red-600'
              : isPicked
                ? 'border-sky-400 bg-sky-50 text-sky-700'
                : 'border-slate-200 bg-surface'
        } disabled:opacity-100`}
      >
        {text}
      </button>
    );
  };

  return (
    <div className={exerciseCls}>
      <Title>Найдите пары</Title>
      <Middle>
        {/* One grid with equal rows: both columns stay level when a translation takes two lines. */}
        <div className="grid auto-rows-fr grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
          {left.flatMap((p, i) => [tile('sk', i, p.sk, p.sk), tile('ru', i, right[i].ru, right[i].sk)])}
        </div>
      </Middle>
    </div>
  );
}
