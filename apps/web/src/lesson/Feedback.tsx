import { stripAccents, type DiffPart } from '@sk/shared';
import type { Feedback as FB } from './evaluate';

const TITLES = {
  correct: 'Отлично!',
  accents: 'Почти! Проверьте диакритику',
  wrong: 'Неправильно',
};

/** Bottom sheet after "Проверить": verdict, the right answer and a word diff. */
export function Feedback({
  fb,
  onContinue,
  onMineIsRight,
}: {
  fb: FB;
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
    <div className={`animate-pop ${tone} px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4`}>
      <div className="mx-auto max-w-xl space-y-3">
        <p className="text-xl font-extrabold">
          {ok ? '✓ ' : fb.verdict === 'accents' ? '⚠ ' : '✗ '}
          {TITLES[fb.verdict]}
        </p>
        {fb.diff && <Diff parts={fb.diff} />}
        {!ok && fb.correctText && (
          <p>
            <span className="font-bold">Правильный ответ: </span>
            <span lang="sk">{fb.correctText}</span>
          </p>
        )}
        {ok && fb.correctText && (
          <p className="text-sm">
            Ещё вариант: <span lang="sk">{fb.correctText}</span>
          </p>
        )}
        {fb.note && <p className="text-sm opacity-90">💡 {fb.note}</p>}
        <div className="flex items-center gap-3">
          {!ok && onMineIsRight && (
            <button type="button" onClick={onMineIsRight} className="text-sm font-semibold underline underline-offset-2">
              Мой ответ тоже верный
            </button>
          )}
          <button type="button" autoFocus onClick={onContinue} className={`btn ml-auto w-full sm:w-auto ${button}`}>
            Продолжить
          </button>
        </div>
      </div>
    </div>
  );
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
