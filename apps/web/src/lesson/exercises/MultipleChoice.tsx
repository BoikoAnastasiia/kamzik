import { useEffect } from 'react';
import { Speaker } from '../../components/Speaker';
import { AFTER_SOUND, playLine, speak } from '../../speech';
import { DialogContext, MyFace, ReplyText } from './Dialog';
import { Options } from './Choice';
import { Middle, Title, exerciseCls, type ExerciseProps } from './types';

export function MultipleChoice({ ex, checked, answer, onChange }: ExerciseProps<'multiple_choice'>) {
  // Keys 1–4 pick an option.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (!checked && i >= 0 && i < ex.options.length) choose(ex.options[i]);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const choose = (o: string) => {
    onChange(o);
    if (ex.promptLang === 'ru') speak(o);
  };
  // After checking a dialog reply, the right line is played in the speaker's voice.
  useEffect(() => {
    if (!checked || !ex.context) return;
    const t = setTimeout(() => void playLine({ sk: ex.answer, audio: ex.audio }), AFTER_SOUND);
    return () => clearTimeout(t);
  }, [checked, ex]);

  if (ex.context) {
    return (
      <div className={exerciseCls}>
        <Title>Помогите ответить</Title>
        <DialogContext lines={ex.context} me={ex.me} checked={checked} />
        <div className="mb-3 flex flex-row-reverse items-center justify-between gap-2">
          {ex.me && <MyFace who={ex.me} reply={ex.answer} lines={ex.context} />}
          <ReplyText
            text={ex.prompt}
            reply={{ sk: ex.answer, audio: ex.audio }}
            checked={checked}
            className="text-base font-bold sm:text-lg text-slate-700"
          />
        </div>
        <Middle>
          <Options options={ex.options} right={ex.answer} checked={checked} answer={answer} onChange={onChange} />
        </Middle>
      </div>
    );
  }

  return (
    <div className={exerciseCls}>
      <Title>{ex.promptLang === 'ru' ? 'Как это по-словацки?' : 'Что это значит?'}</Title>
      <div className="mb-6 flex items-center gap-3">
        {ex.promptLang === 'sk' && <Speaker text={ex.prompt} />}
        <p className="text-2xl font-semibold">{ex.prompt}</p>
      </div>
      <Middle>
      <div data-answer className="grid gap-2 sm:gap-3">
        {ex.options.map((o, i) => {
          const selected = answer === o;
          const state = checked && o === ex.answer ? 'right' : checked && selected ? 'wrong' : selected ? 'sel' : '';
          return (
            <button
              key={o}
              type="button"
              disabled={checked}
              onClick={() => choose(o)}
              className={`btn justify-start text-left normal-case tracking-normal py-2.5 text-base font-semibold sm:py-3 sm:text-lg ${
                state === 'right'
                  ? 'border-green-500 bg-green-50 text-green-700'
                  : state === 'wrong'
                    ? 'border-red-400 bg-red-50 text-red-600'
                    : state === 'sel'
                      ? 'border-sky-400 bg-sky-50 text-sky-700'
                      : 'border-slate-200 bg-surface'
              } disabled:opacity-100`}
            >
              <span className="mr-3 rounded-lg border-2 border-slate-200 px-2 text-sm text-slate-400">{i + 1}</span>
              {o}
            </button>
          );
        })}
      </div>
      </Middle>
    </div>
  );
}
