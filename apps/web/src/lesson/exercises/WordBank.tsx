import { useEffect, useMemo, useRef } from 'react';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Speaker } from '../../components/Speaker';
import { shuffleSeeded } from '../../components/util';
import { Mascot } from '../../components/Mascot';
import { AFTER_SOUND, playLine, speak, useSounding } from '../../speech';
import { Bubble } from './Typing';
import { dropSpareHoles, isHole } from '../retry';
import { showWordsBelow } from '../ScrollHint';
import { DialogContext, MyFace, ReplyText } from './Dialog';
import { Middle, Title, exerciseCls, type ExerciseProps } from './types';

/** `retry`: how many places the retry started with (the right words of the last try and the empty ones); 0 on a first try. */
export function WordBank({ ex, checked, answer, onChange, retry }: ExerciseProps<'word_bank'> & { retry: number }) {
  // Tiles are identified by index, because the same word can appear twice.
  const tiles = useMemo(() => wordBankTiles(ex), [ex]);
  const chosen: number[] = useMemo(() => (Array.isArray(answer) ? (answer as unknown as string[]).map(Number) : []), [answer]);
  // The player gets the words; the tile indexes are kept in data attributes.
  const emit = (idx: number[]) => onChange(idx.length ? (idx.map(String) as string[]) : null);

  const sound = useSounding();
  const row = useRef<HTMLDivElement>(null);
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
    if (!checked || ex.mode !== 'dialog') return;
    const t = setTimeout(() => void playLine({ sk: ex.acceptedAnswers[0], audio: ex.audio }), AFTER_SOUND);
    return () => clearTimeout(t);
  }, [checked, ex]);

  const add = (i: number) => {
    if (slovakTiles && ex.mode !== 'dialog') speak(tiles[i]);
    const at = chosen.findIndex(isHole);
    emit(at < 0 ? [...chosen, i] : chosen.map((c, j) => (j === at ? i : c)));
    // Started building: the task is read, so bring the rest of the words up.
    showWordsBelow(row.current);
  };
  // On a retry a word sent back leaves its place empty, so the next one lands there
  // (unless enough words are chosen already).
  // Tapping an empty place removes it.
  const remove = (i: number) =>
    emit(
      retry && !isHole(i)
        ? dropSpareHoles(chosen.map((c) => (c === i ? Math.min(0, ...chosen) - 1 : c)), retry)
        : chosen.filter((c) => c !== i),
    );
  // Chosen tiles can be dragged into another order (mouse or finger). A tap without
  // moving is still a click, which sends the tile back.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    emit(arrayMove(chosen, chosen.indexOf(Number(active.id)), chosen.indexOf(Number(over.id))));
  };

  const tileCls =
    'rounded-xl border-2 border-b-4 border-slate-200 bg-surface px-2.5 py-1.5 text-base font-semibold active:translate-y-0.5 active:border-b-2 sm:px-3 sm:py-2 sm:text-lg';
  const holeCls = 'w-16 rounded-xl border-2 border-dashed border-sky-400 bg-sky-50 px-2.5 py-1.5 text-base sm:w-20 sm:px-3 sm:py-2 sm:text-lg';
  const rowCls = 'flex flex-wrap content-start gap-1.5 sm:gap-2';
  // Takes the height of the full answer (plus one spare word) from the start, so the tiles
  // below stay where they are while words move up.
  const spare = [...ex.distractors].sort((a, b) => b.length - a.length)[0];

  return (
    <div className={exerciseCls}>
      {ex.mode === 'listen' ? (
        <>
          <Title>Соберите фразу, которую услышали</Title>
          <div className="mb-4 flex items-center justify-center gap-4 sm:mb-8">
            <Mascot
              headphones
              lively
              size={96}
              className="h-16 w-16 shrink-0 sm:h-24 sm:w-24"
              action={sound?.text === ex.prompt ? (sound.slow ? 'music-slow' : 'music') : undefined}
            />
            <Speaker text={ex.prompt} size="lg" />
            <Speaker text={ex.prompt} slow />
          </div>
          {checked && ex.ru && <p className="-mt-4 mb-4 text-center text-slate-500">{ex.ru}</p>}
        </>
      ) : ex.mode === 'dialog' ? (
        <>
          <Title>Помогите ответить</Title>
          <DialogContext lines={ex.context ?? []} me={ex.me} checked={checked} />
          <div className="mb-3 flex flex-row-reverse items-center justify-between gap-2 sm:mb-4">
            {ex.me && <MyFace who={ex.me} reply={ex.acceptedAnswers[0]} lines={ex.context ?? []} />}
            <div className="min-w-0">
              <p className="mb-0.5 text-xs font-bold uppercase text-slate-400">Ваша реплика — {ex.me}:</p>
              <ReplyText
                text={ex.prompt}
                reply={{ sk: ex.acceptedAnswers[0], audio: ex.audio }}
                checked={checked}
                className="text-base text-slate-600 sm:text-lg"
              />
            </div>
          </div>
        </>
      ) : (
        <>
          <Title>{ex.mode === 'sk_ru' ? 'Переведите на русский' : 'Составьте перевод'}</Title>
          <Bubble speak={ex.mode === 'sk_ru' ? ex.prompt : undefined}>{ex.prompt}</Bubble>
        </>
      )}
      <Middle>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={chosen} strategy={rectSortingStrategy} disabled={checked}>
          <div ref={row} data-answer className="mb-4 grid border-y-2 border-slate-200 py-2 *:[grid-area:1/1] sm:mb-8 sm:min-h-28 sm:py-3">
            <div className={`${rowCls} invisible`} aria-hidden>
              {[...ex.answer, ...(spare ? [spare] : [])].map((w, i) => (
                <span key={i} className={tileCls}>{w}</span>
              ))}
            </div>
            <div className={rowCls}>
            {chosen.map((i) => (
              <ChosenTile key={i} id={i} text={tiles[i]} disabled={checked} onClick={() => remove(i)} className={isHole(i) ? holeCls : tileCls} lang={slovakTiles ? 'sk' : 'ru'} />
            ))}
            </div>
          </div>
        </SortableContext>
      </DndContext>
      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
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
      </Middle>
    </div>
  );
}

/** A tile in the answer row: tap to send it back, drag to move it. */
function ChosenTile({
  id,
  text,
  disabled,
  onClick,
  className,
  lang,
}: {
  id: number;
  /** Undefined for an empty place. */
  text?: string;
  disabled: boolean;
  onClick: () => void;
  className: string;
  lang: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  return (
    <button
      ref={setNodeRef}
      type="button"
      disabled={disabled}
      onClick={onClick}
      lang={lang}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${className} ${disabled ? '' : 'touch-none'} ${isDragging ? 'relative z-10 cursor-grabbing shadow-lg' : ''}`}
      {...attributes}
      {...listeners}
      aria-label={text ? undefined : 'Пустое место: выберите слово'}
    >
      {text ?? '\u00a0'}
    </button>
  );
}

type Bank = { answer: string[]; distractors: string[]; id: string };

/** All tiles in the order they are shown. */
export const wordBankTiles = (ex: Bank): string[] => shuffleSeeded([...ex.answer, ...ex.distractors], ex.id);

/** The words of a word-bank answer, from the tile indexes it stores. */
export function wordBankWords(ex: Bank, answer: string[]): string[] {
  const tiles = wordBankTiles(ex);
  return answer.map((i) => tiles[Number(i)]);
}
