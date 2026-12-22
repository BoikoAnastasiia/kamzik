import { useEffect, useMemo } from 'react';
import { Speaker } from '../../components/Speaker';
import { shuffleSeeded } from '../../components/util';
import { playLine, speak } from '../../speech';
import { Bubble } from './Typing';
import { DialogContext } from './Dialog';
import { Title, type ExerciseProps } from './types';

export function WordBank({ ex, checked, answer, onChange }: ExerciseProps<'word_bank'>) {
  // Tiles are identified by index, because the same word can appear twice.
  const tiles = useMemo(() => shuffleSeeded([...ex.answer, ...ex.distractors], ex.id), [ex]);
  const chosen: number[] = useMemo(() => (Array.isArray(answer) ? (answer as unknown as string[]).map(Number) : []), [answer]);
  // The player gets the words; the tile indexes are kept in data attributes.
  const emit = (idx: number[]) => onChange(idx.length ? (idx.map(String) as string[]) : null);

  const slovakTiles = ex.mode !== 'sk_ru';
  // Tile indexes of the main answer (a repeated word takes the next free tile).
  const right = useMemo(() => {
    const out = new Set<number>();
    for (const w of ex.answer) {
      const i = tiles.findIndex((t, j) => t === w && !out.has(j));
      if (i >= 0) out.add(i);
    }
    return out;
  }, [ex, tiles]);
  useEffect(() => {
    if (ex.mode === 'listen' || ex.mode === 'sk_ru') speak(ex.prompt);
  }, [ex]);
  // A dialog reply is played in the speaker's own voice once checked.
  useEffect(() => {
    if (checked && ex.mode === 'dialog') playLine({ sk: ex.acceptedAnswers[0], audio: ex.audio });
  }, [checked, ex]);

  const add = (i: number) => {
    if (slovakTiles && ex.mode !== 'dialog') speak(tiles[i]);
    emit([...chosen, i]);
  };
  const remove = (i: number) => emit(chosen.filter((c) => c !== i));

  const tileCls =
    'rounded-xl border-2 border-b-4 border-slate-200 bg-white px-3 py-2 text-lg font-semibold active:translate-y-0.5 active:border-b-2';

  return (
    <div>
      {ex.mode === 'listen' ? (
        <>
          <Title>Соберите фразу, которую услышали</Title>
          <div className="mb-8 flex items-center justify-center gap-4">
            <Speaker text={ex.prompt} size="lg" />
            <Speaker text={ex.prompt} slow />
          </div>
          {checked && ex.ru && <p className="-mt-4 mb-4 text-center text-slate-500">{ex.ru}</p>}
        </>
      ) : ex.mode === 'dialog' ? (
        <>
          <Title>Помогите ответить</Title>
          <DialogContext lines={ex.context ?? []} me={ex.me} checked={checked} />
          <p className="mb-2 text-sm font-bold uppercase text-slate-400">Ваша реплика — {ex.me}:</p>
          <p className="mb-4 text-lg text-slate-600">{ex.prompt}</p>
        </>
      ) : (
        <>
          <Title>{ex.mode === 'sk_ru' ? 'Переведите на русский' : 'Составьте перевод'}</Title>
          <Bubble speak={ex.mode === 'sk_ru' ? ex.prompt : undefined}>{ex.prompt}</Bubble>
        </>
      )}
      <div className="mb-8 flex min-h-28 flex-wrap content-start gap-2 border-y-2 border-slate-200 py-3">
        {chosen.map((i) => (
          <button key={i} type="button" disabled={checked} onClick={() => remove(i)} className={tileCls} lang={slovakTiles ? 'sk' : 'ru'}>
            {tiles[i]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {tiles.map((t, i) => {
          // After checking every tile stays readable: the right words are
          // outlined green, the ones you used are faded.
          const after = checked
            ? `${right.has(i) ? 'border-green-400 text-green-700' : 'border-slate-200 text-slate-400'} ${chosen.includes(i) ? 'opacity-50' : ''}`
            : 'disabled:border-slate-100 disabled:bg-slate-100 disabled:text-transparent';
          return (
            <button
              key={i}
              type="button"
              disabled={checked || chosen.includes(i)}
              onClick={() => add(i)}
              className={`${tileCls} ${after}`}
              lang={slovakTiles ? 'sk' : 'ru'}
            >
              {t}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The words of a word-bank answer, from the tile indexes it stores. */
export function wordBankWords(ex: { answer: string[]; distractors: string[]; id: string }, answer: string[]): string[] {
  const tiles = shuffleSeeded([...ex.answer, ...ex.distractors], ex.id);
  return answer.map((i) => tiles[Number(i)]);
}
