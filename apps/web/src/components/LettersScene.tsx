// Listening to a scene: Slovak letters keep turning into the Russian ones that sound the same. Behind
// them is the sound: a solid wave that runs while it plays and sinks to a thin line when it stops.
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
  { d: wavePath(5, 2, 0.1), seconds: 7, opacity: 0.28 },
  { d: wavePath(8, 3, 0.45), seconds: 4.5, opacity: 0.4 },
];

export function LettersScene({ playing }: { playing: boolean }) {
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
      {LETTERS.map((l, i) => {
        // One runs after another; the delay is negative so that the first turn comes soon.
        const style = { animationDelay: `${i * 0.18 - 1.8}s` };
        return (
          <div
            key={l.sk}
            className="letters-tile relative h-14 w-12 rounded-xl border-2 bg-white font-extrabold sm:h-16 sm:w-14"
            style={{ ...style, borderColor: l.color, color: l.color }}
          >
            <span className="letters-sk absolute inset-0 flex items-center justify-center text-3xl" style={style}>{l.sk}</span>
            <span className={`letters-ru absolute inset-0 flex items-center justify-center ${l.ru.length > 1 ? 'text-xl' : 'text-3xl'}`} style={style}>{l.ru}</span>
          </div>
        );
      })}
    </div>
  );
}
