// Flat icons drawn as SVG, used instead of emoji (emoji look different on
// every system and cheap next to the rest of the design).
import type { ReactNode } from 'react';

export type IconName =
  | 'flame'
  | 'bolt'
  | 'flagSk'
  | 'dumbbell'
  | 'speaker'
  | 'turtle'
  | 'check'
  | 'warning'
  | 'cross'
  | 'bulb'
  | 'repeat'
  | 'book'
  | 'play'
  | 'pause'
  | 'restart';

const ICONS: Record<IconName, ReactNode> = {
  // Streak: orange flame with a yellow core.
  flame: (
    <>
      <path d="M12 2.5c.6 3-1.2 4.6-2.8 6.3C7.6 10.5 6 12.3 6 15a6 6 0 0 0 12 0c0-2.4-1.1-4-2.2-5.2-.3 1.3-1 2.2-2 2.6.5-3.3-.4-7.4-1.8-9.9Z" fill="#f97316" />
      <path d="M12 21a3.2 3.2 0 0 1-3.2-3.2c0-1.8 1.4-2.8 2.4-4 .3 1 .9 1.6 1.7 1.9.2-.9.6-1.6 1.2-2.1.7 1 1.1 2.2 1.1 3.4A3.2 3.2 0 0 1 12 21Z" fill="#fde047" />
    </>
  ),
  // XP: yellow lightning bolt.
  bolt: <path d="M13.5 2 5 13.5h6L10 22l9-12h-6.2L13.5 2Z" fill="#f59e0b" stroke="#d97706" strokeWidth="1.2" strokeLinejoin="round" />,
  // Slovak tricolour with a simplified shield.
  flagSk: (
    <>
      <clipPath id="icon-flag-sk">
        <rect x="1" y="4.5" width="22" height="15" rx="3.5" />
      </clipPath>
      <g clipPath="url(#icon-flag-sk)">
        <rect x="1" y="4.5" width="22" height="5" fill="#fff" />
        <rect x="1" y="9.5" width="22" height="5" fill="#0b4ea2" />
        <rect x="1" y="14.5" width="22" height="5" fill="#ee1c25" />
      </g>
      <rect x="1" y="4.5" width="22" height="15" rx="3.5" fill="none" stroke="#e2e8f0" strokeWidth="1" />
      <path d="M5.5 7.5h6v5.3c0 2-1.4 3.3-3 3.9-1.6-.6-3-1.9-3-3.9V7.5Z" fill="#ee1c25" stroke="#fff" strokeWidth="1" />
      <path d="M8.5 8.6v5.6M6.9 10.2h3.2M6.5 11.8h4" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
    </>
  ),
  dumbbell: (
    <g fill="currentColor">
      <rect x="1.5" y="9" width="3" height="6" rx="1.2" />
      <rect x="4.5" y="6.5" width="3.5" height="11" rx="1.4" />
      <rect x="8" y="10.8" width="8" height="2.4" rx="1" />
      <rect x="16" y="6.5" width="3.5" height="11" rx="1.4" />
      <rect x="19.5" y="9" width="3" height="6" rx="1.2" />
    </g>
  ),
  speaker: (
    <>
      <path d="M3.5 9.5h3.5L12 5v14l-5-4.5H3.5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" fill="currentColor" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  // Slow playback.
  turtle: (
    <g fill="currentColor">
      <path d="M4 15.5a7 6 0 0 1 14 0Z" />
      <circle cx="20" cy="13.2" r="2.3" />
      <rect x="5.2" y="15" width="3" height="3.5" rx="1.2" />
      <rect x="13.6" y="15" width="3" height="3.5" rx="1.2" />
      <path d="M4.2 14.6 2 15.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M8 11.5h6M11 9.3v4.5" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity="0.6" />
    </g>
  ),
  check: <path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />,
  warning: (
    <>
      <path d="M12 3.5 22 20H2L12 3.5Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 9.5v4.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="17.2" r="1.3" fill="currentColor" />
    </>
  ),
  cross: <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />,
  bulb: (
    <>
      <path d="M12 2.5a6.5 6.5 0 0 0-3.9 11.7c.6.5.9 1.2.9 2V17h6v-.8c0-.8.3-1.5.9-2A6.5 6.5 0 0 0 12 2.5Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
      <rect x="9" y="18" width="6" height="2" rx="1" fill="#94a3b8" />
      <rect x="10" y="20.5" width="4" height="1.6" rx="0.8" fill="#94a3b8" />
    </>
  ),
  repeat: (
    <>
      <path d="M19 12a7 7 0 0 1-12.2 4.7M5 12a7 7 0 0 1 12.2-4.7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M18.6 3.5v4.6h-4.6M5.4 20.5v-4.6H10" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  play: <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.4-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5Z" fill="currentColor" />,
  pause: (
    <>
      <rect x="6" y="5" width="4.2" height="14" rx="1.4" fill="currentColor" />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.4" fill="currentColor" />
    </>
  ),
  restart: (
    <>
      <path d="M5.5 12a6.5 6.5 0 1 0 2-4.7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M7 3.5v4.4h4.4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  book: (
    <>
      <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 6.5v13" stroke="currentColor" strokeWidth="2.2" />
    </>
  ),
};

export function Icon({ name, size = 24, className = '', title }: { name: IconName; size?: number; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`inline-block shrink-0 align-[-0.2em] ${className}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {ICONS[name]}
    </svg>
  );
}
