// The people of the dialogs, drawn close up: men are kamzíks in a shepherd's hat, women are slim
// goats with a flower. They look at each other, not at the learner. Animated in index.css (persona-*).
export type Action = 'talk' | 'nod';

const INK = '#33251E';
const COLORS = ['#E0525B', '#3F86DB', '#8E62C9', '#E58A2E'];
/** Russian names and roles of women end in -а/-я. */
const isWoman = (who: string) => /[ая]$/i.test(who);
const colorOf = (who: string) => COLORS[[...who].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];

/** White of the eye, a pupil that glances about, and an eyelid that softens the look. */
function Eye({ x, y, rx, ry, lid, lashes }: { x: number; y: number; rx: number; ry: number; lid: string; lashes?: 1 | -1 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="persona-eye">
        <ellipse rx={rx} ry={ry} fill="#fff" />
        <g className="persona-pupil">
          <ellipse cx={rx * 0.32} cy={ry * 0.12} rx={rx * 0.56} ry={ry * 0.6} fill={INK} />
          <circle cx={rx * 0.52} cy={-ry * 0.16} r={rx * 0.2} fill="#fff" />
        </g>
        <path d={`M${-rx - 0.6} ${-ry * 0.3} A${rx + 0.6} ${ry + 0.6} 0 0 1 ${rx + 0.6} ${-ry * 0.3} Q0 ${-ry * 0.75} ${-rx - 0.6} ${-ry * 0.3} Z`} fill={lid} />
        {lashes && (
          <path
            d={`M${lashes * rx} ${-ry * 0.35} l${lashes * 3.6} -2.6 M${lashes * rx * 0.8} ${-ry * 0.65} l${lashes * 2.8} -3.4`}
            stroke={INK}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        )}
      </g>
    </g>
  );
}

function Mouth({ talking, x, y, lips }: { talking: boolean; x: number; y: number; lips?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {talking ? (
        <g className="persona-mouth">
          <path d="M-7 0 Q0 -2.4 7 0 Q5.6 9 0 9 Q-5.6 9 -7 0 Z" fill={lips ?? INK} />
          <path d="M-5.6 1 Q0 -.8 5.6 1 Q4.4 7.6 0 7.6 Q-4.4 7.6 -5.6 1 Z" fill="#5A2430" />
          <ellipse cx="0" cy="6.2" rx="3" ry="1.6" fill="#F08A8A" />
        </g>
      ) : (
        <path d="M-6 .5 Q1 6 7 -.5" stroke={lips ?? INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      )}
    </g>
  );
}

function Kamzik({ talking, color }: { talking: boolean; color: string }) {
  const coat = '#7A5A47';
  return (
    <>
      <path d="M8 104 C10 84 28 78 50 78 C72 78 90 84 92 104 Z" fill="#5E4436" />
      <path d="M30 82 Q50 96 70 82 L66 78 L34 78 Z" fill={color} />
      <g className="persona-head">
        <path d="M24 50 C10 40 3 46 4 53 C8 62 18 62 27 58 Z M76 50 C90 40 97 46 96 53 C92 62 82 62 73 58 Z" fill={coat} />
        <path d="M22 52 C13 46 8 49 8.500 53 C12 58 18 58 24 56 Z M78 52 C87 46 92 49 91.500 53 C88 58 82 58 76 56 Z" fill="#F2C4B2" />
        <path d="M50 24 C72 24 78 40 77 56 C76 74 66 85 50 85 C34 85 24 74 23 56 C22 40 28 24 50 24 Z" fill={coat} />
        {/* everything on the face is shifted a little: the head is turned to the other one */}
        <path d="M53 34 C58 40 60 50 66 58 C71 66 68 82 53 82 C38 82 34 67 39 58 C45 50 48 41 53 34 Z" fill="#FAEEDC" />
        <Eye x={40} y={52} rx={7.4} ry={8.2} lid={coat} />
        <Eye x={64} y={52} rx={6.8} ry={8.2} lid={coat} />
        <g className="persona-brows" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round">
          <path d="M32 41 Q38 37 44 40" />
          <path d="M60 40 Q65 37 70 41" />
        </g>
        <path d="M48.500 64.500 Q54 62 59.500 64.500 Q58 70 54 70 Q50 70 48.500 64.500 Z" fill={INK} />
        <Mouth talking={talking} x={54} y={73} />
        {/* hooked horns and a shepherd's hat with a feather */}
        <path d="M30 29 C28 18 23 14 18 17 C15 19.5 17 23 20 22 M70 29 C72 18 77 14 82 17 C85 19.5 83 23 80 22" stroke={INK} strokeWidth="4.4" fill="none" strokeLinecap="round" />
        <path d="M34 28 C33 12 40 7 50 7 C60 7 67 12 66 28 Z" fill="#2F3A46" />
        <path d="M33.500 22 Q50 27 66.500 22 L66 29 L34 29 Z" fill={color} />
        <path d="M18 30 Q50 20 82 30 Q80 37 50 35 Q20 37 18 30 Z" fill="#3B4856" />
        <path d="M59 26 C58 16 62 7 69 3 C72 12 69 21 62 27 Z" fill="#F4F1EA" />
        <path d="M60.5 26 Q63 14 68 6" stroke="#B9B2A4" strokeWidth="1" fill="none" />
      </g>
    </>
  );
}

function Koza({ talking, color }: { talking: boolean; color: string }) {
  const coat = '#F0D3AC';
  return (
    <>
      <path d="M22 104 C23 91 36 87 50 87 C64 87 77 91 78 104 Z" fill={color} />
      <path d="M42 70 L58 70 L60 90 Q50 96 40 90 Z" fill="#E2BF93" />
      <g className="persona-head">
        <path d="M43 24 C41 13 36 7 29 5 C31 13 34 20 37 27 Z M57 24 C59 13 64 7 71 5 C69 13 66 20 63 27 Z" fill="#A98B6B" />
        <path d="M31 38 C18 36 9 43 6 55 C15 59 27 55 34 47 Z M69 38 C82 36 91 43 94 55 C85 59 73 55 66 47 Z" fill={coat} />
        <path d="M29 42 C20 41 14 46 11 53 C18 54 25 51 31 46 Z M71 42 C80 41 86 46 89 53 C82 54 75 51 69 46 Z" fill="#F5B9AE" />
        <path d="M50 20 C67 20 72 32 71 45 C70 58 64 80 51 80 C38 80 30 58 29 45 C28 32 33 20 50 20 Z" fill={coat} />
        <path d="M53 55 C62 55 65 62 63 69 C61 76 57 79 52.500 79 C48 79 44 76 42.500 69 C41 62 44 55 53 55 Z" fill="#FFF8EC" />
        <Eye x={41} y={46} rx={6.2} ry={7.4} lid="#D9A9A0" lashes={-1} />
        <Eye x={61.500} y={46} rx={5.8} ry={7.4} lid="#D9A9A0" lashes={1} />
        <g className="persona-brows" stroke="#A9713F" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M34 35.500 Q39 31.500 45 34" />
          <path d="M58 34 Q63 31.500 67.500 35.500" />
        </g>
        <ellipse cx="35" cy="57" rx="4.6" ry="2.8" fill="#F29C93" opacity=".6" />
        <ellipse cx="67" cy="57" rx="3.6" ry="2.8" fill="#F29C93" opacity=".6" />
        <path d="M49.500 59.500 Q53 57.500 56.500 59.500 Q55.500 63 53 63 Q50.500 63 49.500 59.500 Z" fill="#D9807C" />
        <Mouth talking={talking} x={53} y={66.500} lips="#C94F5D" />
        {/* a red fringe swept to the side */}
        <path d="M33 34 C31 20 42 13 53 15 C65 16 71 24 69.500 34 C65 28 60 26 55 26 C49 32 41 33 33 34 Z" fill="#C9743A" />
        <g transform="translate(33 26)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-5.2" rx="3.6" ry="4.6" fill={color} stroke="#fff" strokeWidth=".7" transform={`rotate(${a})`} />
          ))}
          <circle r="2.9" fill="#FFD34D" />
        </g>
      </g>
    </>
  );
}

/** `left`: stands on the right side of the screen and looks to the left. */
export function Persona({ who, action, left = false }: { who: string; action?: Action; left?: boolean }) {
  const Animal = isWoman(who) ? Koza : Kamzik;
  return (
    <svg
      viewBox="0 0 100 100"
      className={`persona ${action ? `persona-${action}` : ''} h-13 w-13 shrink-0 rounded-full bg-sky-100 sm:h-16 sm:w-16`}
      role="img"
      aria-label={who}
    >
      <g transform={left ? 'translate(100 0) scale(-1 1)' : undefined}>
        <Animal talking={action === 'talk'} color={colorOf(who)} />
      </g>
    </svg>
  );
}
