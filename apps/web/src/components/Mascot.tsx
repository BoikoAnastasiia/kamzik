// Kamzík: a Tatra chamois, the app's mascot. Drawn in SVG, animated with CSS
// (see index.css: mascot-*). Moods change the eyes and mouth.
export type Mood = 'idle' | 'happy' | 'sad';

export function Mascot({ size = 64, mood = 'idle', className = '' }: { size?: number; mood?: Mood; className?: string }) {
  const happy = mood === 'happy';
  const sad = mood === 'sad';
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`mascot ${happy ? 'mascot-happy' : ''} ${className}`}
      role="img"
      aria-label="Камзик"
    >
      {/* shadow */}
      <ellipse cx="60" cy="114" rx="30" ry="4" fill="#0f172a" opacity="0.08" />
      <g className="mascot-body">
        {/* neck and chest */}
        <path d="M38 96 Q36 78 48 72 L72 72 Q84 78 82 96 Q80 112 60 112 Q40 112 38 96 Z" fill="#a8693a" />
        <path d="M50 84 Q60 80 70 84 Q70 104 60 106 Q50 104 50 84 Z" fill="#f3dfc1" />
        <g className="mascot-head">
          {/* horns: black, straight up, hooked back at the tips */}
          <path d="M50 32 Q46 18 47 10 Q47.5 4 41 5" stroke="#1f2937" strokeWidth="6.5" fill="none" strokeLinecap="round" />
          <path d="M70 32 Q74 18 73 10 Q72.5 4 79 5" stroke="#1f2937" strokeWidth="6.5" fill="none" strokeLinecap="round" />
          {/* ears */}
          <g className="mascot-ear-l">
            <path d="M36 40 Q18 34 14 44 Q24 52 38 48 Z" fill="#a8693a" />
            <path d="M33 42 Q22 40 19 44 Q26 48 34 46 Z" fill="#f2b8a0" />
          </g>
          <g className="mascot-ear-r">
            <path d="M84 40 Q102 34 106 44 Q96 52 82 48 Z" fill="#a8693a" />
            <path d="M87 42 Q98 40 101 44 Q94 48 86 46 Z" fill="#f2b8a0" />
          </g>
          {/* head */}
          <path d="M34 50 Q34 26 60 26 Q86 26 86 50 Q86 70 74 80 Q66 86 60 86 Q54 86 46 80 Q34 70 34 50 Z" fill="#c4834f" />
          {/* pale face */}
          <path d="M42 50 Q42 34 60 34 Q78 34 78 50 Q78 68 70 78 Q64 84 60 84 Q56 84 50 78 Q42 68 42 50 Z" fill="#f6e7cf" />
          {/* the chamois mask: dark stripes from the horns over the eyes */}
          <path d="M46 32 Q44 46 50 60 Q53 64 54 58 Q52 46 52 32 Z" fill="#4a2c1a" />
          <path d="M74 32 Q76 46 70 60 Q67 64 66 58 Q68 46 68 32 Z" fill="#4a2c1a" />
          {/* eyes */}
          {happy ? (
            <>
              <path d="M45 51 Q50 45 55 51" stroke="#111827" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path d="M65 51 Q70 45 75 51" stroke="#111827" strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <g className="mascot-eyes">
              <circle cx="50" cy="50" r="6.5" fill="#111827" />
              <circle cx="70" cy="50" r="6.5" fill="#111827" />
              <circle cx="52.3" cy="47.6" r="2.4" fill="#fff" />
              <circle cx="72.3" cy="47.6" r="2.4" fill="#fff" />
              <circle cx="48" cy="53" r="1.1" fill="#fff" opacity="0.8" />
              <circle cx="68" cy="53" r="1.1" fill="#fff" opacity="0.8" />
            </g>
          )}
          {sad && (
            <>
              <path d="M43 41 L55 44" stroke="#4a2c1a" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M77 41 L65 44" stroke="#4a2c1a" strokeWidth="2.5" strokeLinecap="round" />
            </>
          )}
          {/* cheeks */}
          <ellipse cx="45" cy="63" rx="5" ry="3" fill="#f59e8b" opacity="0.55" />
          <ellipse cx="75" cy="63" rx="5" ry="3" fill="#f59e8b" opacity="0.55" />
          {/* nose and mouth */}
          <ellipse cx="60" cy="68" rx="5" ry="3.4" fill="#3b2416" />
          <ellipse cx="58.6" cy="67" rx="1.4" ry="0.9" fill="#fff" opacity="0.5" />
          {sad ? (
            <path d="M55 78 Q60 74 65 78" stroke="#3b2416" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          ) : happy ? (
            <path d="M54 73 Q60 81 66 73 Q60 76 54 73 Z" fill="#3b2416" />
          ) : (
            <path d="M56 74 Q60 77 64 74" stroke="#3b2416" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          )}
        </g>
      </g>
    </svg>
  );
}
