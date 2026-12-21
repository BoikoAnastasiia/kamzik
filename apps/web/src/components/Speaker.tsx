import { speak } from '../speech';

export function Speaker({ text, size = 'md', slow = false }: { text: string; size?: 'sm' | 'md' | 'lg'; slow?: boolean }) {
  const cls = { sm: 'h-8 w-8 text-base', md: 'h-12 w-12 text-xl', lg: 'h-20 w-20 text-4xl' }[size];
  return (
    <button
      type="button"
      onClick={() => speak(text, slow)}
      className={`${cls} shrink-0 rounded-2xl border-b-4 border-sky-600 bg-sky-500 text-white active:translate-y-0.5 active:border-b-2`}
      aria-label={slow ? 'Прослушать медленно' : 'Прослушать'}
      title={slow ? 'Медленно' : 'Прослушать'}
    >
      {slow ? '🐢' : '🔊'}
    </button>
  );
}
