// Kamzík: a Tatra chamois, the app's mascot. A round plush with a small head sunk into the
// winter coat and a forelock between short hooked horns. Flat SVG, animated with CSS
// (see index.css: mascot-*). Moods change the eyes, brows, mouth and ears.
export type Mood = 'idle' | 'happy' | 'sad';
/** What the character is doing: talking, nodding to somebody, swaying to the sound in headphones. */
export type Action = 'talk' | 'nod' | 'music' | 'music-slow';

const KAMZIK = {
  coat: '#6B5141',
  bib: '#A58670',
  leg: '#4E3C31',
  horn: '#3B2E28',
  face: '#F8ECD8',
  band: '#B08A6C',
  eye: '#2A211C',
  blush: '#F4A9A0',
  earIn: '#F2C4B2',
  tongue: '#EE8E8E',
};
/** His friend: lighter fur, a headscarf, eyelashes and an earring. */
const KOZA: typeof KAMZIK = { ...KAMZIK, coat: '#C79A74', bib: '#E6CBAE', leg: '#8F6A4E', horn: '#5A463A', face: '#FFF6E8', band: '#DDB794' };
const SCARVES = ['#D9434E', '#3B7DD8', '#8A5BC7'];
const SCARF = 'M-22 5 C-25 -13 -14 -21 0 -21 C14 -21 25 -13 22 5 C19 -6 11 -12.5 0 -12.5 C-11 -12.5 -19 -6 -22 5 Z';
const DOTS = [[-17.5, -7], [-10.5, -14.5], [0, -17], [10.5, -14.5], [17.5, -7]];
const KNOT = 'M0 18.5 C-4 14.5 -11 15 -11 18.5 C-11 22 -4 22.5 0 18.5 C4 22.5 11 22 11 18.5 C11 15 4 14.5 0 18.5 Z';

// Scalloped (fluffy) closed outline around an ellipse.
function fluff(cx: number, cy: number, rx: number, ry: number, n: number, bump: number) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = cx + rx * Math.cos(a);
    const y = cy + ry * Math.sin(a);
    if (i === 0) {
      d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
      continue;
    }
    const m = a - Math.PI / n;
    d += ` Q${(cx + (rx + bump) * Math.cos(m)).toFixed(1)} ${(cy + (ry + bump) * Math.sin(m)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + 'Z';
}

const BODY = fluff(60, 78, 37, 30, 16, 3.5);
const BELLY = fluff(60, 92, 15, 11, 9, 2.5);
const HORN =
  'M2.5 -13 C2.5 -21 4 -27.5 11 -28 C17 -28.4 20.5 -23.5 18.6 -19.6 C17.6 -17.6 14.4 -18.2 14.6 -20.6 C14.8 -22.4 13.4 -23 12.4 -22.2 C11.2 -21.2 11.5 -17 11.5 -13 Z';
const EAR = 'M14 -3 C17 -13 28 -16 35 -11 C33 -2 24 3 14 0 Z';
const EAR_INNER = 'M19 -4 C21 -10 27 -12 31.5 -9.8 C30 -4.6 25 -1.4 19 -2.6 Z';
const BAND = 'M5.5 -11.5 L10.5 -11.5 C14 -7 15 1 13.6 7 C11.6 11.4 5.6 11.8 4.2 9.4 C3.7 4 4.5 -8 5.5 -11.5 Z';
const FACE =
  'M0 -11.5 C5 -16.5 17.5 -14 17.5 -1 C17.5 11 9 17 0 17 C-9 17 -17.5 11 -17.5 -1 C-17.5 -14 -5 -16.5 0 -11.5 Z';
const TUFT = 'M-5.5 -15.5 C-8.5 -20 -3.5 -23.5 -1.2 -20.6 C0 -24.5 5.5 -23.4 4.4 -19.8 C8 -20 8 -15 5.2 -15 Z';
const CHIN_FUR =
  'M-18 9.5 Q-15.5 12.6 -12.4 13.8 Q-9.4 14.2 -8 16.2 Q-4.2 15.6 -3 17.6 Q0 16.6 3 17.6 Q4.2 15.6 8 16.2 Q9.4 14.2 12.4 13.8 Q15.5 12.6 18 9.5 L21 23 L-21 23 Z';
const HEAD_AT = 'translate(60 47) scale(1.06)';

function Ear({ side, droop, C }: { side: 'l' | 'r'; droop: number; C: typeof KAMZIK }) {
  return (
    <g className={`mascot-ear-${side}`}>
      <g transform={`${side === 'l' ? 'scale(-1 1) ' : ''}rotate(${droop} 16 -3)`}>
        <path d={EAR} fill={C.coat} />
        <path d={EAR_INNER} fill={C.earIn} />
      </g>
    </g>
  );
}

function Head({ mood, C, scarf, talking, headphones }: { mood: Mood; C: typeof KAMZIK; scarf?: string; talking: boolean; headphones: boolean }) {
  const happy = mood === 'happy';
  const sad = mood === 'sad';
  const eyeY = sad ? 3.6 : 3;
  const glint = sad ? 2.1 : 1.8;
  const glint2 = sad ? 1.1 : 0.8;
  return (
    <g transform={`${HEAD_AT}${sad ? ' rotate(-9 0 14)' : ''}`}>
      <g className="mascot-head">
        <g transform="translate(0 -13) scale(1 .86) translate(0 13)">
          <path d={HORN} fill={C.horn} transform="scale(-1 1)" />
          <path d={HORN} fill={C.horn} />
        </g>
        <Ear C={C} side="l" droop={sad ? 38 : 0} />
        <Ear C={C} side="r" droop={sad ? 38 : 0} />
        <ellipse cx="0" cy="0" rx="21" ry="19" fill={C.coat} />
        <path d={FACE} fill={C.face} />
        <path d={BAND} fill={C.band} transform="scale(-1 1)" />
        <path d={BAND} fill={C.band} />
        {scarf ? (
          <>
            <path d={SCARF} fill={scarf} />
            {DOTS.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="1.3" fill="#fff" opacity=".9" />
            ))}
          </>
        ) : (
          <path d={TUFT} fill={C.coat} />
        )}
        <g className="mascot-eyes">
          {happy ? (
            <>
              <path d="M-13.5 4.5 Q-9 -3.5 -4.5 4.5" stroke={C.eye} strokeWidth="2.8" fill="none" strokeLinecap="round" />
              <path d="M4.5 4.5 Q9 -3.5 13.5 4.5" stroke={C.eye} strokeWidth="2.8" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx="-9" cy={eyeY} rx="4.5" ry="5.5" fill={C.eye} />
              <ellipse cx="9" cy={eyeY} rx="4.5" ry="5.5" fill={C.eye} />
              <circle cx="-10.4" cy="0.8" r={glint} fill="#fff" />
              <circle cx="7.6" cy="0.8" r={glint} fill="#fff" />
              <circle cx="-7.4" cy="5.6" r={glint2} fill="#fff" />
              <circle cx="10.6" cy="5.6" r={glint2} fill="#fff" />
            </>
          )}
        </g>
        {scarf && !happy && (
          <path
            d="M-13 0 L-16 -2.2 M-11.6 -1.8 L-13.8 -4.6 M13 0 L16 -2.2 M11.6 -1.8 L13.8 -4.6"
            stroke={C.eye}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        )}
        {scarf && <circle cx="22.5" cy="8" r="2.1" fill="#F5B921" />}
        {sad && (
          <>
            <path d="M-12.5 -5.2 Q-8.5 -7.6 -5 -8.6" stroke={C.horn} strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M12.5 -5.2 Q8.5 -7.6 5 -8.6" stroke={C.horn} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </>
        )}
        <ellipse cx="-15" cy="10" rx="3.4" ry="2.2" fill={C.blush} opacity=".75" />
        <ellipse cx="15" cy="10" rx="3.4" ry="2.2" fill={C.blush} opacity=".75" />
        <ellipse cx="0" cy="8.8" rx="2.5" ry="1.7" fill={C.horn} />
        {talking ? (
          <g className="mascot-mouth">
            <ellipse cx="0" cy="13.4" rx="3.6" ry="3" fill={C.horn} />
            <ellipse cx="0" cy="14.8" rx="2" ry="1.2" fill={C.tongue} />
          </g>
        ) : happy ? (
          <>
            <path d="M-4.4 10.8 Q0 18 4.4 10.8 Z" fill={C.horn} stroke={C.horn} strokeWidth="1" strokeLinejoin="round" />
            <ellipse cx="0" cy="13.6" rx="1.9" ry="1.3" fill={C.tongue} />
          </>
        ) : sad ? (
          <path d="M-2.4 13 Q0 11.2 2.4 13" stroke={C.horn} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M-3 11.2 Q-1.5 13.4 0 11.4 Q1.5 13.4 3 11.2" stroke={C.horn} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        )}
        {headphones && (
          <>
            <path d="M-21 0 C-23 -29 23 -29 21 0" stroke="#0284c7" strokeWidth="3.4" fill="none" strokeLinecap="round" />
            {[-26, 18.5].map((x) => (
              <rect key={x} x={x} y="-6" width="7.5" height="15" rx="3.6" fill="#0ea5e9" stroke="#0369a1" strokeWidth="1" />
            ))}
          </>
        )}
      </g>
    </g>
  );
}

export function Mascot({
  size = 64,
  mood = 'idle',
  className = '',
  action,
  friend,
  headphones = false,
  portrait = false,
}: {
  size?: number;
  mood?: Mood;
  className?: string;
  action?: Action;
  /** Draws his friend instead; the name picks the colour of her headscarf. */
  friend?: string;
  headphones?: boolean;
  /** Only the head and shoulders, for small sizes. */
  portrait?: boolean;
}) {
  const C = friend ? KOZA : KAMZIK;
  const scarf = friend ? SCARVES[[...friend].reduce((n, c) => n + c.charCodeAt(0), 0) % SCARVES.length] : undefined;
  return (
    <svg
      viewBox={portrait ? '16 8 88 88' : '0 0 120 120'}
      width={size}
      height={size}
      className={`mascot mascot-${mood} ${action ? `mascot-${action}` : ''} ${portrait ? 'mascot-portrait' : ''} ${className}`}
      role="img"
      aria-label={friend ? 'Козочка' : 'Камзик'}
    >
      <ellipse cx="60" cy="113" rx="32" ry="3.5" fill="#0f172a" opacity="0.08" />
      <g className="mascot-all">
        <g className="mascot-body">
          <rect x="42" y="100" width="15" height="12" rx="6" fill={C.leg} />
          <rect x="63" y="100" width="15" height="12" rx="6" fill={C.leg} />
          <path d={BODY} fill={C.coat} />
          <path d={BELLY} fill={C.bib} />
        </g>
        <Head mood={mood} C={C} scarf={scarf} talking={action === 'talk'} headphones={headphones} />
        {/* fur over the chin, so head and body read as one plush */}
        <path transform={HEAD_AT} fill={C.coat} d={CHIN_FUR} />
        {scarf && <path transform={HEAD_AT} fill={scarf} d={KNOT} />}
      </g>
    </svg>
  );
}

/** The character for a person in a dialog. Russian names and roles of women end in -а/-я. */
export function Persona({ who, action, className = '' }: { who: string; action?: Action; className?: string }) {
  return <Mascot portrait size={44} friend={/[ая]$/i.test(who) ? who : undefined} action={action} className={`shrink-0 ${className}`} />;
}
