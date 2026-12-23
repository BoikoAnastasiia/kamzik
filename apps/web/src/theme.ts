import { create } from 'zustand';

export type Theme = 'light' | 'dark';
const KEY = 'sk-theme';

/** Saved choice, else the system setting. */
function initial(): Theme {
  const saved = localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function apply(t: Theme) {
  document.documentElement.classList.toggle('dark', t === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#131f24' : '#16a34a');
}

export const useTheme = create<{ theme: Theme; setTheme: (t: Theme) => void }>((set) => {
  const theme = initial();
  apply(theme);
  return {
    theme,
    setTheme: (t) => {
      localStorage.setItem(KEY, t);
      apply(t);
      set({ theme: t });
    },
  };
});
