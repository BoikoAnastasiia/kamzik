// Kamzík when something went wrong: only his face, close up, drawn as a kid (big low eyes, a high
// forehead, stubs of horns, hanging ears), so that one feels sorry for him. He looks down, then up at
// the learner with wet eyes, his lip trembles, he sniffs and looks down again. Animated in index.css (sad-*).
// Plain dark eyes with glints: with whites and pupils he looked creepy.
import type { ReactNode } from 'react';

const INK = '#33251E';
const COAT = '#7A5C49';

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
          <path d="M30 27 C27 20 27 13 31.500 11.500 C36 10.500 40 16 41 24 Z" fill="#4E3C31" stroke="#4E3C31" strokeWidth="2" strokeLinejoin="round" />
        </Both>
        <path d="M50 19 C75 19 89 36 89 58 C89 80 72 93 50 93 C28 93 11 80 11 58 C11 36 25 19 50 19 Z" fill={COAT} />
        <path d="M50 36 C60 25 83 32 83 61 C83 78 68 88 50 88 C32 88 17 78 17 61 C17 32 40 25 50 36 Z" fill="#FBF0DF" />
        <path d="M41 29 C35 21 42 14 47 18.500 C48.500 11 59 12 58 19.500 C65 18 66 28 59 30 C54 34 46 33 41 29 Z" fill={COAT} />
        <g className="sad-look">
          <Both>
            <path d="M23 47 C29 40 40 43 42 54 C44 67 40 76 31 75.500 C21 75 17 55 23 47 Z" fill="#DDBE9F" />
            <ellipse cx="25" cy="77.500" rx="5.6" ry="3.6" fill="#F6A5A0" opacity=".75" />
            <path className="sad-brow" d="M24.500 47.500 Q31 46 37.500 41.500" stroke="#4E3C31" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          </Both>
          <g className="sad-eyes">
            {/* not mirrored: the light falls on both eyes from the same side */}
            {[31, 69].map((x) => (
              <g key={x} transform={`translate(${x} 61)`}>
                <ellipse rx="9.6" ry="11" fill={INK} />
                <path d="M-7.6 3.5 Q0 8 7.6 3.5 Q5.500 9.800 0 9.800 Q-5.500 9.800 -7.6 3.5 Z" fill="#8A5F46" />
                <g className="sad-glint">
                  <circle cx="-3" cy="-4.4" r="3.8" fill="#fff" />
                  <circle cx="4" cy="2.4" r="2" fill="#fff" />
                  <circle cx="-3.6" cy="4.8" r="1.1" fill="#fff" />
                </g>
              </g>
            ))}
          </g>
          {/* a tear that gathers in the corner and never falls */}
          <path className="sad-tear" d="M77 68 C80 71.500 81.500 73.500 81.500 75.600 A3.700 3.700 0 0 1 74.100 75.600 C74.100 73.500 75 71 77 68 Z" fill="#8FD3F5" stroke="#5DB6E4" strokeWidth=".8" />
          <path className="sad-nose" d="M46 72.500 Q50 70.500 54 72.500 Q53.200 76 50 76.300 Q46.800 76 46 72.500 Z" fill={INK} />
          <path className="sad-mouth" d="M44.500 83.400 Q47.200 80 50 81 Q52.800 80 55.500 83.400" stroke={INK} strokeWidth="2.1" fill="none" strokeLinecap="round" />
        </g>
        <Both>
          <g className="sad-ear">
            <path d="M22 31 C10 30 0 42 -1 60 C-1.500 72 3 79 8 78 C15 76 17 62 20 52 C22 45 26 40 28 36 Z" fill="#6B4F3E" />
            <path d="M17 38 C9 40 4 50 4 61 C4 68 6 72 8.500 71 C12 68.500 13 58 15.500 50 C17 45.500 19 42 20 40 Z" fill="#F2BFB0" />
          </g>
        </Both>
      </g>
    </svg>
  );
}
