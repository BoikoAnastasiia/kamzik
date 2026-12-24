// Listening to a scene: Slovak letters slowly turn into the Russian ones that sound the same, over a
// calm sound wave. A pause freezes everything. Animated in index.css (letters-*).
const LETTERS = [
  { sk: 'Š', ru: 'Ш', color: '#E0525B' },
  { sk: 'Č', ru: 'Ч', color: '#3F86DB' },
  { sk: 'Ž', ru: 'Ж', color: '#8E62C9' },
  { sk: 'C', ru: 'Ц', color: '#D97B1E' },
  { sk: 'Ň', ru: 'НЬ', color: '#16A34A' },
];
const BARS = Array.from({ length: 31 }, (_, i) => ({ height: 40 + ((i * 37) % 55), delay: -((i * 0.43) % 3.6) }));

export function LettersScene({ state }: { state: 'idle' | 'playing' | 'paused' | 'done' }) {
  const on = state === 'playing' || state === 'paused';
  return (
    <div
      className={`relative mb-3 flex h-24 items-center justify-center gap-2 overflow-hidden rounded-xl bg-slate-50 sm:mb-4 sm:h-28 sm:gap-4 ${on ? 'letters-on' : ''} ${state === 'paused' ? 'letters-paused' : ''}`}
      aria-hidden
    >
      <div className="absolute inset-x-3 inset-y-2 flex items-center justify-between opacity-30">
        {BARS.map((b, i) => (
          <span key={i} className="letters-bar w-1 rounded-full bg-sky-400" style={{ height: `${b.height}%`, animationDelay: `${b.delay}s` }} />
        ))}
      </div>
      {LETTERS.map((l, i) => {
        // One after another, like a slow wave; the first one turns soon after the start.
        const style = { animationDelay: `${i * 0.9 - 4}s` };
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
