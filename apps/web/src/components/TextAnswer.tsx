import { useEffect, useRef } from 'react';

const LETTERS = ['á', 'ä', 'č', 'ď', 'é', 'í', 'ĺ', 'ľ', 'ň', 'ó', 'ô', 'ŕ', 'š', 'ť', 'ú', 'ý', 'ž'];

/** Text box for answers, with a row of Slovak letters for Slovak answers. */
export function TextAnswer({
  value,
  onChange,
  disabled,
  slovak,
  placeholder,
  single,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  slovak: boolean;
  placeholder: string;
  /** One word (gap): a one-line input instead of a text area. */
  single?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  useEffect(() => {
    if (!disabled) ref.current?.focus();
  }, [disabled]);

  const insert = (ch: string) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + ch + value.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const common = {
    ref,
    value,
    disabled,
    placeholder,
    lang: slovak ? 'sk' : 'ru',
    autoCapitalize: 'off',
    autoCorrect: 'off',
    autoComplete: 'off',
    spellCheck: false,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value.replace(/\n/g, '')),
    className:
      'w-full rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 text-lg outline-none focus:border-sky-400 disabled:opacity-70',
  };

  return (
    <div className="space-y-3">
      {single ? <input {...common} /> : <textarea rows={3} {...common} className={`${common.className} resize-none`} />}
      {slovak && !disabled && (
        <div className="flex flex-wrap gap-1.5">
          {LETTERS.map((l) => (
            <button
              key={l}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(l)}
              className="h-10 min-w-10 rounded-xl border-2 border-b-4 border-slate-200 bg-surface px-2 text-lg font-semibold active:translate-y-0.5 active:border-b-2"
            >
              {l}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
