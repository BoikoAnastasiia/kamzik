import { useMemo } from 'react';
import { shuffleSeeded } from '../../components/util';
import { speak } from '../../speech';
import { Bubble } from './Typing';
import { Title, type ExerciseProps } from './types';

export function WordBank({ ex, checked, answer, onChange }: ExerciseProps<'word_bank'>) {
  // Tiles are identified by index, because the same word can appear twice.
  const tiles = useMemo(() => shuffleSeeded([...ex.answer, ...ex.distractors], ex.id), [ex]);
  const chosen: number[] = useMemo(() => (Array.isArray(answer) ? (answer as unknown as string[]).map(Number) : []), [answer]);
  // The player gets the words; the tile indexes are kept in data attributes.
  const emit = (idx: number[]) => onChange(idx.length ? (idx.map(String) as string[]) : null);

  const add = (i: number) => {
    speak(tiles[i]);
    emit([...chosen, i]);
  };
  const remove = (i: number) => emit(chosen.filter((c) => c !== i));

  const tileCls =
    'rounded-xl border-2 border-b-4 border-slate-200 bg-white px-3 py-2 text-lg font-semibold active:translate-y-0.5 active:border-b-2';

  return (
    <div>
      <Title>Составьте перевод</Title>
      <Bubble>{ex.prompt}</Bubble>
      <div className="mb-8 flex min-h-28 flex-wrap content-start gap-2 border-y-2 border-slate-200 py-3">
        {chosen.map((i) => (
          <button key={i} type="button" disabled={checked} onClick={() => remove(i)} className={tileCls} lang="sk">
            {tiles[i]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {tiles.map((t, i) => (
          <button
            key={i}
            type="button"
            disabled={checked || chosen.includes(i)}
            onClick={() => add(i)}
            className={`${tileCls} disabled:border-slate-100 disabled:bg-slate-100 disabled:text-transparent`}
            lang="sk"
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The words of a word-bank answer, from the tile indexes it stores. */
export function wordBankWords(ex: { answer: string[]; distractors: string[]; id: string }, answer: string[]): string[] {
  const tiles = shuffleSeeded([...ex.answer, ...ex.distractors], ex.id);
  return answer.map((i) => tiles[Number(i)]);
}
