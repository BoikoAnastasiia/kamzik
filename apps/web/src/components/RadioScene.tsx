// Listening to a scene: kamzík in headphones next to an old radio. While it plays, the radio
// hums, waves and notes fly out; a pause freezes everything. Animated in index.css (radio-*).
import { Mascot } from './Mascot';

const NOTE = 'M0 0 a4 3.2 -18 1 1 -.2 -2.4 V-15 L9 -17.500 V-3 a4 3.2 -18 1 1 -2 -2.4 V-12.500 L2 -11.200 V0 Z';
const NOTES = [
  { x: 42, color: '#E0525B', delay: 0 },
  { x: 78, color: '#3F86DB', delay: 0.9 },
  { x: 108, color: '#16A34A', delay: 1.8 },
];

export function RadioScene({ state }: { state: 'idle' | 'playing' | 'paused' | 'done' }) {
  const on = state === 'playing' || state === 'paused';
  return (
    <div className={`mb-3 flex items-end justify-center gap-1 sm:mb-4 ${on ? 'radio-on' : ''} ${state === 'paused' ? 'radio-paused' : ''}`} aria-hidden>
      <Mascot headphones size={112} className="h-24 w-24 shrink-0 sm:h-28 sm:w-28" action={on ? 'music' : undefined} />
      <svg viewBox="0 0 150 120" className="h-24 w-30 shrink-0 overflow-visible sm:h-28 sm:w-35">
        <ellipse cx="75" cy="113" rx="54" ry="3.5" fill="#0f172a" opacity="0.08" />
        <g className="radio-waves" stroke="#38BDF8" strokeWidth="3.4" fill="none" strokeLinecap="round">
          <path d="M136 66 Q142 77 136 88" />
          <path d="M143 59 Q152 77 143 95" />
        </g>
        <g className="radio-box">
          <path d="M108 46 L126 15" stroke="#94A3B8" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="126.500" cy="14" r="3.4" fill="#E0525B" />
          <rect x="30" y="104" width="13" height="8" rx="3" fill="#6B3F22" />
          <rect x="107" y="104" width="13" height="8" rx="3" fill="#6B3F22" />
          <path d="M20 66 Q20 44 42 44 H108 Q130 44 130 66 V98 Q130 107 121 107 H29 Q20 107 20 98 Z" fill="#B96B35" />
          <path d="M26 67 Q26 50 43 50 H107 Q124 50 124 67 V96 Q124 101 119 101 H31 Q26 101 26 96 Z" fill="#DB8D4C" />
          <g className="radio-speaker">
            <circle cx="53" cy="76" r="20" fill="#7A4524" />
            <circle cx="53" cy="76" r="16.500" fill="#F6E3C3" />
            <path d="M41 69 H65 M38 76 H68 M41 83 H65" stroke="#C99C68" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <rect x="80" y="58" width="37" height="18" rx="4" fill={on ? '#FFE28A' : '#EAD9B8'} />
          <path d="M85 63 V67 M91 63 V69 M97 63 V67 M103 63 V69 M109 63 V67" stroke="#9A6A3C" strokeWidth="1.5" strokeLinecap="round" />
          <path className="radio-needle" d="M90 59.500 V74.500" stroke="#E0525B" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="88" cy="89" r="6" fill="#7A4524" />
          <circle cx="109" cy="89" r="6" fill="#7A4524" />
          <path d="M88 89 L91 85.500 M109 89 L106 85.500" stroke="#F6E3C3" strokeWidth="1.8" strokeLinecap="round" />
        </g>
        {on &&
          NOTES.map((n) => (
            <g key={n.x} transform={`translate(${n.x} 40)`}>
              <path className="radio-note" style={{ animationDelay: `${n.delay}s` }} d={NOTE} fill={n.color} />
            </g>
          ))}
      </svg>
    </div>
  );
}
