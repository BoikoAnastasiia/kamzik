import { useTheme, type Theme } from '../theme';

const OPTIONS: { id: Theme; label: string }[] = [
  { id: 'light', label: 'Светлая' },
  { id: 'dark', label: 'Тёмная' },
];

/** Two-way switch: light / dark. */
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="flex items-center justify-between text-sm text-slate-500">
      Тема
      <div className="flex rounded-xl border-2 border-slate-200 p-0.5" role="radiogroup" aria-label="Тема">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={theme === o.id}
            onClick={() => setTheme(o.id)}
            className={`rounded-lg px-3 py-1 text-xs font-bold ${theme === o.id ? 'bg-sky-500 text-white' : 'text-slate-500'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
