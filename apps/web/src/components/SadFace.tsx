// Kamzík when something went wrong: only his face, close up. He looks down with his ears hanging,
// then glances up hopefully, blinks and sighs. Animated in index.css (sad-*).
// Plain dark eyes with glints: with whites and pupils he looked creepy.
import type { ReactNode } from 'react';

const INK = '#33251E';
const COAT = '#6B5141';

/** The left half of what is drawn twice; the right one is its mirror. */
const Both = ({ children }: { children: ReactNode }) => (
  <>
    <g>{children}</g>
    <g transform="translate(100 0) scale(-1 1)">{children}</g>
  </>
);

export function SadFace({ size, className = '' }: { size: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`sad ${className}`} role="img" aria-label="Камзик грустит">
      <g className="sad-head">
        <Both>
          <path d="M36 30 C36 17 34 5 25 4 C17 3.500 14 11 18.500 14.500 C21 16 23 13.500 22 11.500 C26 12 27 21 27 32 Z" fill="#3B2E28" stroke="#3B2E28" strokeWidth="1.5" strokeLinejoin="round" />
          <g className="sad-ear">
            <path d="M27 39 C14 37 3 47 -4 66 C-5 69 -3 70.500 0 69.500 C12 67 23 61 29 53 Z" fill={COAT} />
            <path d="M22 44.500 C13 45 6 53 1.500 64.500 C10 61.500 18 57 23.500 51.500 Z" fill="#F2C4B2" />
          </g>
        </Both>
        <path d="M50 22 C70 22 82 35 82 54 C82 76 68 92 50 92 C32 92 18 76 18 54 C18 35 30 22 50 22 Z" fill={COAT} />
        <path d="M50 37 C57 29 76 33 76 54 C76 72 64 86.500 50 86.500 C36 86.500 24 72 24 54 C24 33 43 29 50 37 Z" fill="#F8ECD8" />
        <path d="M42 30 C37 22 43 17 47.500 21 C49 15 58 16 57 22 C63 21 64 29 58 31 C54 34 46 34 42 30 Z" fill={COAT} />
        <g className="sad-look">
          <Both>
            <path d="M31 41 C37 37 43 41 43.500 50 C44 62 41 69 34 68 C27 67 26 47 31 41 Z" fill="#C6A284" />
            <ellipse cx="27.500" cy="70" rx="5" ry="3.2" fill="#F4A9A0" opacity=".8" />
            <path className="sad-brow" d="M28 44.500 Q33 42.500 39 38.500" stroke="#4E3C31" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          </Both>
          <g className="sad-eyes">
            {/* not mirrored: the light falls on both eyes from the same side */}
            {[35.5, 64.5].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy="57" rx="7.2" ry="8.4" fill={INK} />
                <circle cx={x - 2} cy="53.4" r="2.8" fill="#fff" />
                <circle cx={x + 2.4} cy="60.4" r="1.3" fill="#fff" />
              </g>
            ))}
          </g>
          <path d="M45.500 67 Q50 65 54.500 67 Q53.500 71 50 71.500 Q46.500 71 45.500 67 Z" fill={INK} />
          <path className="sad-mouth" d="M45 78.500 Q50 74.500 55 78.500" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
