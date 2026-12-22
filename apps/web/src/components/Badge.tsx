// Achievement badges: one SVG picture per family, the number on a ribbon.
// Hover animations live in index.css (badge-*).
import type { Family } from '../achievements';

const COLORS: Record<Family, { ring: string; bg: string }> = {
  gerlach: { ring: '#f97316', bg: '#e0f2fe' },
  slovak: { ring: '#eab308', bg: '#fef9c3' },
  halusky: { ring: '#65a30d', bg: '#ecfccb' },
  kofola: { ring: '#9a3412', bg: '#ffedd5' },
  makcen: { ring: '#db2777', bg: '#fce7f3' },
  cicmany: { ring: '#57534e', bg: '#f5f5f4' },
  kroj: { ring: '#dc2626', bg: '#fef2f2' },
};

export function Badge({
  family,
  goal,
  locked = false,
  size = 112,
  variant = 'key',
}: {
  family: Family;
  goal: number;
  locked?: boolean;
  size?: number;
  variant?: MakcenVariant;
}) {
  const c = COLORS[family];
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`badge badge-${family} ${locked ? 'badge-locked' : ''}`}
      aria-hidden
    >
      <circle cx="60" cy="58" r="54" fill={c.ring} />
      <circle cx="60" cy="58" r="46" fill={c.bg} />
      <circle cx="60" cy="58" r="46" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="3 5" opacity="0.8" />
      <g className="badge-art">{family === 'makcen' ? MAKCEN[variant] : ART[family]}</g>
      {/* the number: big, serif, in the badge colour with a white outline, over the picture */}
      <text
        className="badge-number"
        x="60"
        y="107"
        textAnchor="middle"
        fontSize={String(goal).length > 3 ? 27 : 34}
        fill={c.ring}
        stroke="#fff"
        strokeWidth="6"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {goal.toLocaleString('ru-RU')}
      </text>
    </svg>
  );
}

const ART: Record<Family, React.ReactNode> = {
  // A Tatra peak with the Slovak flag; the sun rises and the flag waves.
  gerlach: (
    <>
      <circle className="badge-sun" cx="82" cy="40" r="9" fill="#fbbf24" />
      <path d="M20 88 L46 50 L60 68 L76 52 L100 88 Z" fill="#94a3b8" />
      <path d="M28 88 L58 34 L90 88 Z" fill="#475569" />
      <path d="M58 34 L49 50 L54 47 L58 52 L63 47 L68 50 Z" fill="#fff" />
      <line x1="58" y1="35" x2="58" y2="17" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
      <g className="badge-flag">
        <rect x="58" y="17" width="15" height="3" fill="#fff" stroke="#cbd5e1" strokeWidth="0.5" />
        <rect x="58" y="20" width="15" height="3" fill="#2563eb" />
        <rect x="58" y="23" width="15" height="3" fill="#dc2626" />
        {/* the coat of arms, so it is the Slovak flag and not the Russian one */}
        <path d="M61 18.5 H66 V22.5 C66 24.5 64.5 25.3 63.5 25.8 C62.5 25.3 61 24.5 61 22.5 Z" fill="#dc2626" stroke="#fff" strokeWidth="0.7" />
        <path d="M63.5 19.3 V24 M62.3 20.6 H64.7 M62 21.9 H65" stroke="#fff" strokeWidth="0.6" />
      </g>
    </>
  ),
  // The coat of arms with a little crown; a shine sweeps over, sparkles twinkle.
  slovak: (
    <>
      <path d="M50 26 L54 18 L60 24 L66 18 L70 26 Z" fill="#eab308" stroke="#a16207" strokeWidth="1" />
      <clipPath id="badge-shield">
        <path d="M40 30 H80 V58 C80 74 70 82 60 88 C50 82 40 74 40 58 Z" />
      </clipPath>
      <path d="M40 30 H80 V58 C80 74 70 82 60 88 C50 82 40 74 40 58 Z" fill="#dc2626" />
      <path d="M40 70 Q47 62 53 68 Q60 57 67 68 Q73 62 80 70 L80 74 C76 80 68 85 60 88 C52 85 44 80 40 74 Z" fill="#1d4ed8" />
      <rect x="58" y="36" width="4" height="30" fill="#fff" />
      <rect x="51" y="42" width="18" height="4" fill="#fff" />
      <rect x="48" y="51" width="24" height="4" fill="#fff" />
      <g clipPath="url(#badge-shield)">
        <rect className="badge-shine" x="20" y="20" width="10" height="80" fill="#fff" opacity="0.55" transform="skewX(-20)" />
      </g>
      <path d="M40 30 H80 V58 C80 74 70 82 60 88 C50 82 40 74 40 58 Z" fill="none" stroke="#fff" strokeWidth="2.5" />
      <path className="badge-spark" d="M30 40 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z" fill="#facc15" />
      <path className="badge-spark badge-spark-2" d="M88 66 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 Z" fill="#facc15" />
    </>
  ),
  // A pot of halušky with bryndza and bacon; steam rises.
  halusky: (
    <>
      <g className="badge-steam" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round">
        <path d="M48 40 q-4 -6 0 -12 q4 -6 0 -12" />
        <path d="M60 38 q-4 -6 0 -12 q4 -6 0 -12" />
        <path d="M72 40 q-4 -6 0 -12 q4 -6 0 -12" />
      </g>
      <g className="badge-pot">
        <ellipse cx="44" cy="52" rx="6" ry="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
        <ellipse cx="54" cy="49" rx="6" ry="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
        <ellipse cx="66" cy="49" rx="6" ry="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
        <ellipse cx="76" cy="52" rx="6" ry="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
        <ellipse cx="60" cy="54" rx="22" ry="5" fill="#fffbeb" />
        <rect x="50" y="48" width="4" height="3" rx="1" fill="#b91c1c" />
        <rect x="68" y="51" width="4" height="3" rx="1" fill="#b91c1c" />
        <path d="M30 56 Q30 88 60 88 Q90 88 90 56 Z" fill="#475569" />
        <ellipse cx="60" cy="56" rx="30" ry="5" fill="none" stroke="#334155" strokeWidth="3" />
        <rect x="22" y="60" width="9" height="5" rx="2.5" fill="#334155" />
        <rect x="89" y="60" width="9" height="5" rx="2.5" fill="#334155" />
        <path d="M40 70 q20 8 40 0" fill="none" stroke="#64748b" strokeWidth="2" />
      </g>
    </>
  ),
  // Draft Kofola in a half-litre mug, the way it is poured in Slovak pubs,
  // with a little piglet (a nod to the Christmas ads); the piglet hops, bubbles rise.
  kofola: (
    <>
      <path d="M78 44 H85 Q92 44 92 51 V67 Q92 74 85 74 H78" fill="none" stroke="#cbd5e1" strokeWidth="5" />
      <path d="M44 34 H78 V83 Q78 88 73 88 H49 Q44 88 44 83 Z" fill="#e0f2fe" opacity="0.8" />
      <path d="M47 40 H75 V82 Q75 85 72 85 H50 Q47 85 47 82 Z" fill="#5b2412" />
      <g fill="#fff" opacity="0.18">
        {[52, 64, 76].flatMap((y) => [53, 61, 69].map((x) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2.5" ry="4" />))}
      </g>
      <g className="badge-bubbles" fill="#fbbf24">
        <circle cx="52" cy="80" r="1.6" />
        <circle cx="62" cy="83" r="1.3" />
        <circle cx="70" cy="79" r="1.8" />
        <circle cx="57" cy="72" r="1.1" />
      </g>
      <path d="M44 34 H78 V83 Q78 88 73 88 H49 Q44 88 44 83 Z" fill="none" stroke="#94a3b8" strokeWidth="2" />
      <g className="badge-foam" fill="#fdf6e3" stroke="#e7d7b1" strokeWidth="1">
        <path d="M76 38 Q81 39 80 47 Q79 52 76 49 Z" />
        <circle cx="47" cy="34" r="6" />
        <circle cx="55" cy="30" r="7" />
        <circle cx="65" cy="30" r="7" />
        <circle cx="74" cy="34" r="6" />
        <rect x="44" y="33" width="34" height="8" stroke="none" />
      </g>
      <g className="badge-piggy">
        <path d="M24 63 L22 54 L30 59 Z" fill="#f9a8d4" stroke="#ec4899" strokeWidth="1" />
        <path d="M44 63 L46 54 L38 59 Z" fill="#f9a8d4" stroke="#ec4899" strokeWidth="1" />
        <circle cx="34" cy="70" r="12" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1.5" />
        <circle cx="29.5" cy="66" r="1.6" fill="#1f2937" />
        <circle cx="38.5" cy="66" r="1.6" fill="#1f2937" />
        <circle cx="26" cy="72" r="2.2" fill="#f472b6" opacity="0.5" />
        <circle cx="42" cy="72" r="2.2" fill="#f472b6" opacity="0.5" />
        <ellipse cx="34" cy="73" rx="5.5" ry="4" fill="#f9a8d4" stroke="#ec4899" strokeWidth="1.2" />
        <circle cx="32" cy="73" r="1" fill="#be185d" />
        <circle cx="36" cy="73" r="1" fill="#be185d" />
        <circle cx="46" cy="79" r="3" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1.2" />
      </g>
    </>
  ),
  makcen: null, // drawn by MAKCEN below, one of three variants
  // A dark Čičmany log house with white patterns; the patterns draw themselves.
  cicmany: (
    <>
      <path d="M30 56 L60 28 L90 56 Z" fill="#292524" />
      <rect x="34" y="56" width="52" height="32" fill="#3f2a1d" />
      <g className="badge-pattern" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M46 50 L60 38 L74 50" />
        <path d="M56 46 L60 42 L64 46 L60 50 Z" />
        <path d="M37 62 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4" />
        <path d="M37 84 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4" />
        <path d="M40 69 v8 M36 73 h8 M80 69 v8 M76 73 h8" />
      </g>
      <rect x="53" y="66" width="14" height="12" fill="#fde68a" stroke="#fff" strokeWidth="1.5" />
      <path d="M60 66 V78 M53 72 H67" stroke="#3f2a1d" strokeWidth="1.5" />
    </>
  ),
  // A folk-embroidery flower; it spins and opens.
  kroj: (
    <>
      <path d="M60 64 Q58 78 60 90" stroke="#15803d" strokeWidth="3" fill="none" />
      <path d="M60 80 Q46 78 42 68 Q54 68 60 80 Z" fill="#16a34a" />
      <path d="M60 80 Q74 78 78 68 Q66 68 60 80 Z" fill="#16a34a" />
      <g className="badge-flower">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx="60" cy="38" rx="7" ry="13" fill={a % 120 ? '#ef4444' : '#1d4ed8'} transform={`rotate(${a} 60 50)`} />
        ))}
        <circle cx="60" cy="50" r="8" fill="#facc15" stroke="#fff" strokeWidth="2" />
        <circle cx="60" cy="50" r="3" fill="#dc2626" />
      </g>
      <circle cx="34" cy="40" r="3" fill="#ef4444" />
      <circle cx="86" cy="40" r="3" fill="#1d4ed8" />
    </>
  ),
};

// Mäkčeň: three variants to choose from (preview block on the achievements page).
export type MakcenVariant = 'key' | 'check' | 'pencil';
export const MAKCEN_VARIANTS: { id: MakcenVariant; name: string }[] = [
  { id: 'key', name: 'А. Клавиша Č' },
  { id: 'check', name: 'Б. Галочка' },
  { id: 'pencil', name: 'В. Карандаш' },
];

const LETTER_C = (
  <text x="60" y="86" textAnchor="middle" fontSize="58" fontWeight="900" fill="#831843" fontFamily="inherit">
    c
  </text>
);

const MAKCEN: Record<MakcenVariant, React.ReactNode> = {
  // A keyboard key "č": the key goes down, the mäkčeň jumps off, flips and lands back.
  key: (
    <>
      <rect x="30" y="34" width="60" height="54" rx="10" fill="#9d174d" />
      <g className="badge-keycap">
        <rect x="30" y="28" width="60" height="54" rx="10" fill="#fff" stroke="#9d174d" strokeWidth="2.5" />
        <rect x="36" y="32" width="48" height="42" rx="7" fill="#fdf2f8" />
        <text x="60" y="70" textAnchor="middle" fontSize="40" fontWeight="900" fill="#831843" fontFamily="inherit">
          c
        </text>
        <path className="badge-hacek" d="M51 37 L60 45 L69 37" fill="none" stroke="#db2777" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
  // The mäkčeň is a green tick of a right answer; it draws itself, sparkles flash.
  check: (
    <>
      {LETTER_C}
      <path className="badge-tick" d="M47 30 L57 40 L74 22" fill="none" stroke="#16a34a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path className="badge-spark" d="M30 32 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z" fill="#facc15" />
      <path className="badge-spark badge-spark-2" d="M88 46 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 Z" fill="#facc15" />
    </>
  ),
  // A pencil writes the mäkčeň over the c again and again.
  pencil: (
    <>
      {LETTER_C}
      <path className="badge-write" d="M49 30 L60 40 L71 30" fill="none" stroke="#db2777" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <g className="badge-pencil">
        <g transform="rotate(35 71 30)">
          <path d="M71 30 L67 22 H75 Z" fill="#fde68a" />
          <path d="M71 30 L69.5 27 H72.5 Z" fill="#334155" />
          <rect x="67" y="6" width="8" height="16" fill="#f59e0b" />
          <rect x="67" y="2" width="8" height="4" rx="1" fill="#f9a8d4" />
        </g>
      </g>
    </>
  ),
};
