import { stripAccents, type DiffPart } from '@sk/shared';
import { Mascot } from '../components/Mascot';
import type { Feedback as FB } from './evaluate';
import { Icon } from '../components/Icon';

const TITLES = {
  correct: 'Отлично!',
  accents: 'Почти! Проверьте диакритику',
  wrong: 'Неправильно',
};

/** Bottom sheet after "Проверить": verdict, the right answer and a word diff. */
export function Feedback({
  fb,
  mascot,
  onContinue,
  onMineIsRight,
}: {
  fb: FB;
  /** Kamzík beside the verdict; not when one already reacts in the task. */
  mascot: boolean;
  onContinue: () => void;
  onMineIsRight?: () => void;
}) {
  const ok = fb.verdict === 'correct';
  const tone = ok
    ? 'bg-green-100 text-green-800'
    : fb.verdict === 'accents'
      ? 'bg-amber-100 text-amber-900'
      : 'bg-red-100 text-red-800';
  const button = ok
    ? 'border-green-700 bg-green-600 text-white'
    : fb.verdict === 'accents'
      ? 'border-amber-600 bg-amber-500 text-white'
      : 'border-red-700 bg-red-500 text-white';

  return (
    <div className={`animate-pop ${tone} px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-10 sm:py-8`}>
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        {mascot && <Mascot size={80} mood={ok ? 'happy' : 'sad'} className="hidden shrink-0 sm:block" />}
        {/* On phones a long explanation scrolls inside, so the exercise above stays visible. */}
        <div className="max-h-[38dvh] min-w-0 flex-1 space-y-2 overflow-y-auto sm:max-h-none">
        <p className="flex items-center gap-2 text-xl font-extrabold">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/25">
            <Icon name={ok ? 'check' : fb.verdict === 'accents' ? 'warning' : 'cross'} size={20} />
          </span>
          {fb.lenient ? 'Засчитано! Но проверьте диакритику' : TITLES[fb.verdict]}
        </p>
        {fb.diff && <Diff parts={capitalized(fb.diff, fb.correctText)} />}
        {!ok && fb.correctText && (
          <p>
            <span className="font-bold">Правильный ответ: </span>
            <span lang="sk">{fb.correctText}</span>
          </p>
        )}
        {fb.lenient && fb.correctText && (
          <p>
            <span className="font-bold">Правильно пишется: </span>
            <span lang="sk">{fb.correctText}</span>
          </p>
        )}
        {ok && !fb.lenient && fb.correctText && (
          <p className="text-sm">
            Ещё вариант: <span lang="sk">{fb.correctText}</span>
          </p>
        )}
        {fb.note && (
          <p className="flex gap-2 whitespace-pre-line text-sm opacity-95">
            <Icon name="bulb" size={20} className="mt-px" />
            <span>{fb.note}</span>
          </p>
        )}
        </div>
        <div className="flex items-center gap-3 sm:flex-col-reverse sm:items-end">
          {!ok && onMineIsRight && (
            <button type="button" onClick={onMineIsRight} className="text-sm font-semibold underline underline-offset-2">
              Мой ответ тоже верный
            </button>
          )}
          <button type="button" autoFocus onClick={onContinue} className={`btn ml-auto w-full sm:min-w-48 sm:w-auto ${button}`}>
            Продолжить
          </button>
        </div>
      </div>
    </div>
  );
}

/** The checker compares lowercase words; show the first one with a capital like the answer. */
function capitalized(parts: DiffPart[], answer?: string): DiffPart[] {
  if (!answer || !/^\p{Lu}/u.test(answer) || parts.length === 0) return parts;
  const up = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  const [p, ...rest] = parts;
  const first: DiffPart =
    p.kind === 'ok'
      ? { ...p, word: up(p.word) }
      : p.kind === 'extra'
        ? p
        : p.kind === 'missing'
          ? { ...p, expected: up(p.expected) }
          : { ...p, got: up(p.got), expected: up(p.expected) };
  return [first, ...rest];
}

function Diff({ parts }: { parts: DiffPart[] }) {
  return (
    <p className="flex flex-wrap gap-x-1.5 gap-y-1 text-lg leading-snug" lang="sk">
      {parts.map((p, i) => {
        switch (p.kind) {
          case 'ok':
            return <span key={i}>{p.word}</span>;
          case 'accent':
            return <AccentWord key={i} got={p.got} expected={p.expected} />;
          case 'wrong':
            return (
              <span key={i}>
                <s className="text-red-600 decoration-2">{p.got}</s>{' '}
                <span className="rounded bg-green-200 px-1 font-semibold text-green-900">{p.expected}</span>
              </span>
            );
          case 'missing':
            return (
              <span key={i} className="rounded bg-green-200 px-1 font-semibold text-green-900" title="Пропущено">
                +{p.expected}
              </span>
            );
          case 'extra':
            return (
              <s key={i} className="text-red-600 decoration-2" title="Лишнее">
                {p.got}
              </s>
            );
        }
      })}
    </p>
  );
}

/** The expected word with the letters whose accents differ underlined. */
function AccentWord({ got, expected }: { got: string; expected: string }) {
  const g = [...got];
  const e = [...expected];
  const same = g.length === e.length && stripAccents(got) === stripAccents(expected);
  return (
    <span className="rounded bg-amber-200/70 px-1 font-semibold" title={`Вы написали: ${got}`}>
      {same
        ? e.map((ch, i) =>
            ch === g[i] ? (
              <span key={i}>{ch}</span>
            ) : (
              <span key={i} className="text-amber-700 underline decoration-2 underline-offset-4">
                {ch}
              </span>
            ),
          )
        : expected}
    </span>
  );
}
