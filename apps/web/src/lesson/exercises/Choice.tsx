import { useEffect } from 'react';
import { speak } from '../../speech';
import { Bubble } from './Typing';
import { Middle, Title, exerciseCls, type ExerciseProps } from './types';

/** Big option buttons; keys 1–4 pick one. */
export function Options({
  options,
  right,
  checked,
  answer,
  onChange,
  lang = 'sk',
}: {
  lang?: string;
  options: string[];
  right: string;
  checked: boolean;
  answer: unknown;
  onChange: (a: string) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (!checked && i >= 0 && i < options.length) onChange(options[i]);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });
  return (
    <div data-answer className="grid gap-2 sm:gap-3">
      {options.map((o, i) => {
        const selected = answer === o;
        const state = checked && o === right ? 'right' : checked && selected ? 'wrong' : selected ? 'sel' : '';
        return (
          <button
            key={o}
            type="button"
            disabled={checked}
            onClick={() => onChange(o)}
            lang={lang}
            className={`btn relative px-12 py-2.5 text-base sm:py-3 sm:text-lg font-semibold normal-case tracking-normal ${
              state === 'right'
                ? 'border-green-500 bg-green-50 text-green-700'
                : state === 'wrong'
                  ? 'border-red-400 bg-red-50 text-red-600'
                  : state === 'sel'
                    ? 'border-sky-400 bg-sky-50 text-sky-700'
                    : 'border-slate-200 bg-surface'
            } disabled:opacity-100`}
          >
            <span className="absolute left-4 rounded-lg border-2 border-slate-200 px-2 text-sm text-slate-400">{i + 1}</span>
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function GapChoice({ ex, checked, answer, onChange }: ExerciseProps<'gap_choice'>) {
  const pick = (o: string) => {
    speak(o);
    onChange(o);
  };
  const shown = typeof answer === 'string' ? answer : '';
  return (
    <div className={exerciseCls}>
      <Title>{ex.answer.includes(' ') ? 'Вставьте пропущенные слова' : 'Вставьте пропущенное слово'}</Title>
      <Bubble>{ex.ru}</Bubble>
      <p className="mb-4 text-xl leading-relaxed sm:mb-8 sm:text-2xl font-semibold" lang="sk">
        {ex.before}
        <span
          className={`mx-1 inline-block min-w-24 border-b-2 px-1 text-center ${
            shown ? 'border-sky-400 text-sky-600' : 'border-slate-400'
          }`}
        >
          {shown || '\u00a0'}
        </span>
        {ex.after}
      </p>
      <Middle>
        <Options options={ex.options} right={ex.answer} checked={checked} answer={answer} onChange={pick} />
      </Middle>
    </div>
  );
}

export function SpellChoice({ ex, checked, answer, onChange }: ExerciseProps<'spell_choice'>) {
  return (
    <div className={exerciseCls}>
      <Title>{ex.title ?? 'Как правильно пишется?'}</Title>
      <Bubble>{ex.prompt}</Bubble>
      <Middle>
        <Options options={ex.options} right={ex.answer} checked={checked} answer={answer} onChange={onChange} />
      </Middle>
    </div>
  );
}
