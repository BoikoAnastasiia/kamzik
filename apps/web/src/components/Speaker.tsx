import { speak } from '../speech';
import { Icon } from './Icon';

export function Speaker({ text, size = 'md', slow = false }: { text: string; size?: 'sm' | 'md' | 'lg'; slow?: boolean }) {
  const cls = { sm: 'h-8 w-8 text-base', md: 'h-12 w-12 text-xl', lg: 'h-16 w-16 text-4xl sm:h-20 sm:w-20' }[size];
  return (
    <button
      type="button"
      onClick={() => speak(text, slow)}
      className={`${cls} grid shrink-0 place-items-center rounded-2xl border-b-4 border-sky-600 bg-sky-500 text-white active:translate-y-0.5 active:border-b-2`}
      aria-label={slow ? 'Прослушать медленно' : 'Прослушать'}
      title={slow ? 'Медленно' : 'Прослушать'}
    >
      <Icon name={slow ? 'turtle' : 'speaker'} size={{ sm: 18, md: 26, lg: 44 }[size]} />
    </button>
  );
}
