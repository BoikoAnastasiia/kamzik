import { useEffect } from 'react';
import { Mascot } from '../../components/Mascot';
import { Speaker } from '../../components/Speaker';
import { TextAnswer } from '../../components/TextAnswer';
import { speak } from '../../speech';
import { Title, type ExerciseProps } from './types';

const text = (a: unknown) => (typeof a === 'string' ? a : '');
const set = (onChange: (a: string | null) => void) => (v: string) => onChange(v.trim() ? v : null);

export function TranslateRuSk({ ex, checked, answer, onChange }: ExerciseProps<'translate_ru_sk'>) {
  return (
    <div>
      <Title>Переведите на словацкий</Title>
      <Bubble>{ex.prompt}</Bubble>
      <TextAnswer value={text(answer)} onChange={set(onChange)} disabled={checked} slovak placeholder="Napíšte po slovensky" />
    </div>
  );
}

export function TranslateSkRu({ ex, checked, answer, onChange }: ExerciseProps<'translate_sk_ru'>) {
  useEffect(() => speak(ex.prompt), [ex.prompt]);
  return (
    <div>
      <Title>Переведите на русский</Title>
      <Bubble speak={ex.prompt}>{ex.prompt}</Bubble>
      <TextAnswer value={text(answer)} onChange={set(onChange)} disabled={checked} slovak={false} placeholder="Напишите по-русски" />
    </div>
  );
}

export function ListenType({ ex, checked, answer, onChange }: ExerciseProps<'listen_type'>) {
  useEffect(() => speak(ex.sk), [ex.sk]);
  return (
    <div>
      <Title>Напишите, что услышали</Title>
      <div className="mb-6 flex items-center justify-center gap-4">
        <Speaker text={ex.sk} size="lg" />
        <Speaker text={ex.sk} slow />
      </div>
      {checked && <p className="mb-3 text-center text-slate-500">{ex.ru}</p>}
      <TextAnswer value={text(answer)} onChange={set(onChange)} disabled={checked} slovak placeholder="Napíšte, čo počujete" />
    </div>
  );
}

export function FillGap({ ex, checked, answer, onChange }: ExerciseProps<'fill_gap'>) {
  return (
    <div>
      <Title>Вставьте слово в нужной форме</Title>
      <p className="mb-2 text-slate-500">{ex.ru}</p>
      <p className="mb-4 text-xl leading-relaxed font-semibold">
        {ex.before} <span className="inline-block min-w-16 border-b-2 border-slate-400 px-1 text-sky-600">{checked ? text(answer) : '\u00a0'}</span> {ex.after}
      </p>
      <p className="mb-4 text-slate-600">
        Подсказка: <span className="rounded-lg bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">{ex.hint}</span>
      </p>
      <TextAnswer value={text(answer)} onChange={set(onChange)} disabled={checked} slovak single placeholder={ex.hint} />
    </div>
  );
}

export function Bubble({ children, speak: say }: { children: React.ReactNode; speak?: string }) {
  return (
    <div className="mb-3 flex items-end gap-3 sm:mb-8">
      <Mascot lively size={104} className="h-20 w-20 shrink-0 sm:h-[104px] sm:w-[104px]" />
      <div className="relative mb-3 flex items-center gap-3 rounded-2xl border-2 border-slate-200 px-3 py-2 text-base sm:mb-6 sm:px-4 sm:py-3 sm:text-lg font-semibold before:absolute before:-left-2 before:bottom-4 before:h-3.5 before:w-3.5 before:rotate-45 before:border-b-2 before:border-l-2 before:border-slate-200 before:bg-surface">
        {say && <Speaker text={say} size="sm" />}
        <span lang={say ? 'sk' : 'ru'}>{children}</span>
      </div>
    </div>
  );
}
