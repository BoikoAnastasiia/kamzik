import { useEffect, useState } from 'react';

// Listening to a scene: Slovak letters turn into the Russian ones that sound the same, only one at a
// time and in no particular order, so that the row stays calm. Behind them is the sound: a solid wave that runs while it plays and sinks to a thin line when it stops.
// Animated in index.css (letters-*).
const LETTERS = [
  { sk: 'Š', ru: 'Ш', color: '#E0525B' },
  { sk: 'Č', ru: 'Ч', color: '#3F86DB' },
  { sk: 'Ž', ru: 'Ж', color: '#8E62C9' },
  { sk: 'C', ru: 'Ц', color: '#D97B1E' },
  { sk: 'Ň', ru: 'НЬ', color: '#16A34A' },
];

/** A filled wave, the same above and below the middle, drawn twice in a row so that it can run in a loop. */
function wavePath(fast: number, slow: number, shift: number) {
  const N = 160;
  const bump = (turns: number) => 0.5 + 0.5 * Math.sin(2 * Math.PI * turns);
  const size = (x: number) => 4 + 43 * bump(fast * x + shift) * (0.55 + 0.45 * bump(slow * x + shift * 2));
  const xs = Array.from({ length: N * 2 + 1 }, (_, i) => i / N);
  const top = xs.map((x) => `${(x * 100).toFixed(2)} ${(50 - size(x)).toFixed(1)}`);
  const bottom = xs.map((x) => `${(x * 100).toFixed(2)} ${(50 + size(x)).toFixed(1)}`).reverse();
  return `M${[...top, ...bottom].join('L')}Z`;
}
const WAVES = [
  { d: wavePath(5, 2, 0.1), seconds: 8.4, opacity: 0.28 },
  { d: wavePath(8, 3, 0.45), seconds: 5.4, opacity: 0.4 },
];

/** Which letters show their Russian side now. */
function useTurning() {
  const [russian, setRussian] = useState<number[]>([]);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let recent: number[] = [];
    let timer = 0;
    const next = (wait: number) => {
      timer = window.setTimeout(() => {
        const free = LETTERS.map((_, i) => i).filter((i) => !recent.includes(i));
        const pick = free[Math.floor(Math.random() * free.length)];
        recent = [...recent, pick].slice(-2);
        setRussian((now) => (now.includes(pick) ? now.filter((i) => i !== pick) : [...now, pick]));
        next(1700 + Math.random() * 900);
      }, wait);
    };
    next(1000);
    return () => clearTimeout(timer);
  }, []);
  return russian;
}

export function LettersScene({ playing }: { playing: boolean }) {
  const russian = useTurning();
  return (
    <div
      className="relative mb-3 flex h-24 items-center justify-center gap-2 overflow-hidden rounded-xl bg-sky-50 sm:mb-4 sm:h-28 sm:gap-4"
      aria-hidden
    >
      <div className={`letters-sound absolute inset-0 ${playing ? 'letters-playing' : ''}`}>
        <div className="letters-voice absolute inset-0">
          {WAVES.map((w) => (
            <svg
              key={w.seconds}
              viewBox="0 0 200 100"
              preserveAspectRatio="none"
              className="letters-wave absolute inset-y-0 left-0 h-full w-[200%] max-w-none"
              style={{ animationDuration: `${w.seconds}s` }}
            >
              <path d={w.d} fill="#38BDF8" opacity={w.opacity} />
            </svg>
          ))}
        </div>
      </div>
      {LETTERS.map((l, i) => (
        <div key={l.sk} className="letters-tile relative h-14 w-12 sm:h-16 sm:w-14">
          <div className={`letters-card absolute inset-0 ${russian.includes(i) ? 'letters-turned' : ''}`}>
            {[l.sk, l.ru].map((text) => (
              <span
                key={text}
                className={`letters-face absolute inset-0 flex items-center justify-center rounded-xl border-2 bg-white font-extrabold ${text.length > 1 ? 'text-xl' : 'text-3xl'}`}
                style={{ borderColor: l.color, color: l.color }}
              >
                {text}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
