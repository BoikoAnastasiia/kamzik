// Kamzík: a Tatra chamois, the app's mascot. A round plush with a small head sunk into the
// winter coat and a forelock between short hooked horns. Flat SVG, animated with CSS
// (mascot.css). At rest he smiles and looks at the phrase beside him; now and then he does a short
// act (waves a flag, dances, sniffs a butterfly), and he reacts to the answer. When he is sad,
// only his face is shown (SadFace).
import { useId, type ReactNode } from 'react';
import { SadFace } from './SadFace';
import { useAct, type Act } from './mascotActs';
import './mascot.css';

export type Mood = 'idle' | 'happy' | 'sad';
/** Swaying to the sound in the headphones. */
export type Action = 'music' | 'music-slow';

const C = {
  coat: '#6B5141',
  bib: '#A58670',
  arm: '#5E4638',
  leg: '#4E3C31',
  horn: '#3B2E28',
  face: '#F8ECD8',
  band: '#B08A6C',
  eye: '#2A211C',
  blush: '#F4A9A0',
  earIn: '#F2C4B2',
  tongue: '#EE8E8E',
};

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

/** What the eyes and the mouth do during each act; at rest: open eyes and a smile. */
const FACES: Record<Act, { eyes?: 'open' | 'happy'; mouth?: 'smile' | 'open' | 'oh' | 'chew' | 'crooked' }> = {
  wave: { mouth: 'open' },
  flag: { eyes: 'happy', mouth: 'open' },
  hop: { mouth: 'open' },
  dance: { eyes: 'happy', mouth: 'open' },
  look: { mouth: 'oh' },
  butterfly: { mouth: 'oh' },
  munch: { eyes: 'happy', mouth: 'chew' },
  hat: { mouth: 'smile' },
  yes: { eyes: 'happy', mouth: 'open' },
  oops: { mouth: 'crooked' },
};

function Ear({ side }: { side: 'l' | 'r' }) {
  return (
    <g className={`mascot-ear-${side}`}>
      <g transform={side === 'l' ? 'scale(-1 1)' : undefined}>
        <path d={EAR} fill={C.coat} />
        <path d={EAR_INNER} fill={C.earIn} />
      </g>
    </g>
  );
}

/** A front paw hanging from the shoulder (0 0); whatever it holds turns with it. */
function Arm({ side, children }: { side: 'l' | 'r'; children?: ReactNode }) {
  return (
    <g transform={side === 'l' ? 'translate(29 70)' : 'translate(91 70)'}>
      <g className={`mascot-arm-${side}`}>
        {children}
        <rect x="-5.5" y="-5" width="11" height="27" rx="5.5" fill={C.arm} />
        <path d="M-5.5 14.5 H5.5 V16.500 A5.500 5.500 0 0 1 -5.500 16.500 Z" fill={C.horn} />
      </g>
    </g>
  );
}

const STRIPS = [0, 1, 2, 3, 4, 5, 6];
/** The Slovak flag on a pole. The cloth flies over his head: to the left the edge of a phone would cut it off.
 * It is cut into strips that rise and fall one after another. */
function Flag() {
  return (
    <g transform="translate(0 17) rotate(180)">
      <g className="mascot-flag">
      <rect x="-1.2" y="-57" width="2.4" height="65" rx="1.2" fill="#B98B5E" />
      <circle cy="-58" r="2.2" fill="#F2B632" />
      <g transform="translate(1 -56)">
        {STRIPS.map((i) => (
          <g key={i} className="mascot-cloth" style={{ animationDelay: `${-0.9 + i * 0.12}s` }}>
            <rect x={i * 5} width="5.4" height="8.2" fill="#fff" />
            <rect x={i * 5} y="8" width="5.4" height="8.2" fill="#1F4FA3" />
            <rect x={i * 5} y="16" width="5.4" height="8" fill="#E5202E" />
            <path d={`M${i * 5} 0 h5.4 M${i * 5} 24 h5.4`} stroke="#94A3B8" strokeWidth="1" />
            {i === 6 && <path d="M35.4 0 v24" stroke="#94A3B8" strokeWidth="1" />}
          </g>
        ))}
        <g className="mascot-cloth" style={{ animationDelay: '-.66s' }}>
          <path d="M6 5 H18 V12.5 C18 16.500 15.500 18.600 12 20 C8.500 18.600 6 16.500 6 12.500 Z" fill="#E5202E" stroke="#fff" strokeWidth="1.3" />
          <path d="M7 14.800 Q9 12.600 10.400 13.900 Q12 11.700 13.600 13.900 Q15 12.600 17 14.800 Q15.500 17.700 12 19.200 Q8.500 17.700 7 14.800 Z" fill="#1F4FA3" />
          <path d="M12 6.300 V13.500 M9.900 8.300 H14.100 M9.100 10.700 H14.900" stroke="#fff" strokeWidth="1.3" />
        </g>
      </g>
      </g>
    </g>
  );
}

function Butterfly() {
  return (
    <g className="mascot-butterfly">
      {[1, -1].map((k) => (
        <g key={k} transform={`scale(${k} 1)`}>
          <g className="mascot-wing">
            <path d="M.6 -1 C4 -9.500 12 -9 11 -3.500 C10.500 0 5 1 .6 .6 Z" fill="#F59E0B" />
            <path d="M.6 .4 C5 0 9.500 2.500 7.800 6 C6 8.800 2 6 .6 2 Z" fill="#FBBF24" />
            <circle cx="7.400" cy="-4.400" r="1.500" fill="#fff" opacity=".85" />
          </g>
        </g>
      ))}
      <path d="M0 -3.500 V4.500 M0 -3.500 Q-1.500 -7 -3 -7.500 M0 -3.500 Q1.500 -7 3 -7.500" stroke="#3B2E28" strokeWidth="1.400" strokeLinecap="round" fill="none" />
    </g>
  );
}

/** A mountain daisy held in the teeth. */
function Flower() {
  return (
    <g className="mascot-flower">
      <path d="M1 13 Q9 14.500 15 9.500" stroke="#4D9A3F" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M8 13.500 Q10 18 14 16.500 Q12.500 13 8 13.500 Z" fill="#5FB04E" />
      <g transform="translate(17 7.500)">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cy="-4.400" rx="2.500" ry="3.400" fill="#fff" stroke="#E2D9CC" strokeWidth=".5" transform={`rotate(${a})`} />
        ))}
        <circle r="2.500" fill="#F2B632" />
      </g>
    </g>
  );
}

/** A shepherd's hat with a red band and a feather. */
function Hat() {
  return (
    <g className="mascot-hat">
      <path d="M13 -26 C15 -37 22 -43 27 -44 C27 -37 22 -29 15 -24 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth=".8" />
      <path d="M-14 -17 C-14 -31 -9 -34 0 -34 C9 -34 14 -31 14 -17 Z" fill="#27272F" />
      <path d="M-14.200 -21.500 Q0 -17.500 14.200 -21.500 L14.200 -16.500 Q0 -12.500 -14.200 -16.500 Z" fill="#DC2626" />
      <path d="M-26 -17.500 Q0 -9 26 -17.500 Q25 -12 14 -10.500 Q0 -8.500 -14 -10.500 Q-25 -12 -26 -17.500 Z" fill="#33333D" />
    </g>
  );
}

const Mouth = ({ kind }: { kind: NonNullable<(typeof FACES)[Act]['mouth']> }) => {
  const line = { stroke: C.horn, strokeWidth: 1.7, fill: 'none', strokeLinecap: 'round' as const };
  if (kind === 'open')
    return (
      <>
        <path d="M-5.4 11 Q0 20.500 5.400 11 Q0 12.600 -5.400 11 Z" fill={C.horn} stroke={C.horn} strokeWidth="1" strokeLinejoin="round" />
        <ellipse cx="0" cy="14.400" rx="2.200" ry="1.300" fill={C.tongue} />
      </>
    );
  if (kind === 'oh') return <ellipse cx="0" cy="13.200" rx="1.900" ry="2.200" fill={C.horn} />;
  if (kind === 'chew') return <path className="mascot-chew" d="M-4 12.200 Q0 15 4 12.200" {...line} />;
  if (kind === 'crooked') return <path d="M-4.6 12.400 Q1.500 15.800 6 10.600" {...line} />;
  return <path d="M-5.6 10.800 Q0 17.200 5.600 10.800" {...line} />;
};

function Head({ act, happy, headphones, listening }: { act?: Act; happy: boolean; headphones: boolean; listening: boolean }) {
  const face = act ? FACES[act] : happy ? FACES.yes : {};
  const clip = useId();
  const closed = listening || face.eyes === 'happy';
  return (
    <g transform={HEAD_AT}>
      <g className="mascot-head">
        <g transform="translate(0 -13) scale(1 .86) translate(0 13)">
          <path d={HORN} fill={C.horn} transform="scale(-1 1)" />
          <path d={HORN} fill={C.horn} />
        </g>
        <Ear side="l" />
        <Ear side="r" />
        <ellipse cx="0" cy="0" rx="21" ry="19" fill={C.coat} />
        <path d={FACE} fill={C.face} />
        {/* the face slides over the head, which reads as turning it */}
        {/* stripes and cheeks never leave the light part of the face */}
        <clipPath id={clip}>
          <path d={FACE} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <g className="mascot-look">
            <path d={BAND} fill={C.band} transform="scale(-1 1)" />
            <path d={BAND} fill={C.band} />
          </g>
          {/* the cheeks stay put when he looks aside */}
          <ellipse cx="-11.2" cy="10.2" rx="3.4" ry="2.2" fill={C.blush} opacity=".9" />
          <ellipse cx="11.2" cy="10.2" rx="3.4" ry="2.2" fill={C.blush} opacity=".9" />
        </g>
        <g className="mascot-look">
          <g className="mascot-eyes">
            {closed ? (
              <>
                <path d="M-13.5 4.5 Q-9 -3.5 -4.5 4.5" stroke={C.eye} strokeWidth="2.8" fill="none" strokeLinecap="round" />
                <path d="M4.5 4.5 Q9 -3.5 13.5 4.5" stroke={C.eye} strokeWidth="2.8" fill="none" strokeLinecap="round" />
              </>
            ) : (
              [-9, 9].map((x) => (
                <g key={x} transform={`translate(${x} 2.600)`}>
                  <ellipse rx="4.800" ry="5.800" fill={C.eye} />
                  <circle cx="1.300" cy="-2.400" r="2" fill="#fff" />
                  <circle cx="-1.700" cy="2.200" r=".9" fill="#fff" />
                </g>
              ))
            )}
          </g>
          {act === 'oops' && (
            <path d="M-13 -5 Q-9 -7.200 -5.500 -5.400 M5 -8.200 Q9.500 -11.500 13.500 -7.600" stroke={C.leg} strokeWidth="1.800" fill="none" strokeLinecap="round" />
          )}
          <ellipse cx="0" cy="8.400" rx="2.600" ry="1.800" fill={C.horn} />
          <Mouth kind={face.mouth ?? 'smile'} />
          {act === 'munch' && <Flower />}
        </g>
        <path d={TUFT} fill={C.coat} />
        {act === 'hat' && <Hat />}
        {headphones && (
          <>
            <path d="M-21 0 C-23 -29 23 -29 21 0" stroke="#0284c7" strokeWidth="3.4" fill="none" strokeLinecap="round" />
            {[-26, 18.5].map((x) => (
              <rect key={x} x={x} y="-6" width="7.5" height="15" rx="3.6" fill="#0ea5e9" stroke="#0369a1" strokeWidth="1" />
            ))}
          </>
        )}
        {act === 'butterfly' && <Butterfly />}
      </g>
    </g>
  );
}

export function Mascot({
  size = 64,
  mood = 'idle',
  className = '',
  action,
  headphones = false,
  lively = false,
  act: fixed,
}: {
  size?: number;
  mood?: Mood;
  className?: string;
  action?: Action;
  headphones?: boolean;
  /** Does short random acts and reacts to the answer (MascotCue). */
  lively?: boolean;
  /** Plays just this act. */
  act?: Act;
}) {
  const own = useAct(lively && !action, headphones);
  const act = action ? undefined : (fixed ?? own ?? (mood === 'happy' ? 'yes' : undefined));
  if (mood === 'sad') return <SadFace size={size} className={className} />;
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`mascot ${act ? `act-${act}` : ''} ${action ? `mascot-${action}` : ''} ${className}`}
      role="img"
      aria-label="Камзик"
    >
      <ellipse className="mascot-shadow" cx="60" cy="113" rx="32" ry="3.5" fill="#0f172a" opacity="0.1" />
      <g className="mascot-all">
        <g className="mascot-body">
          <rect x="42" y="100" width="15" height="12" rx="6" fill={C.leg} />
          <rect x="63" y="100" width="15" height="12" rx="6" fill={C.leg} />
          <path d={BODY} fill={C.coat} />
          <path d={BELLY} fill={C.bib} />
        </g>
        <Head act={act} happy={mood === 'happy'} headphones={headphones} listening={!!action} />
        {/* fur over the chin, so head and body read as one plush */}
        <path className="mascot-chin" transform={HEAD_AT} fill={C.coat} d={CHIN_FUR} />
        <Arm side="l">{act === 'flag' && <Flag />}</Arm>
        <Arm side="r" />
      </g>
    </svg>
  );
}
