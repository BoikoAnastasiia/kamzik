import { navigate } from '../App';
import { openMistakes } from '../mistakes';
import { useProgress } from '../store';
import { Icon } from './Icon';

/** "Тренировка" once a lesson is done, and "Работа над ошибками" while there is something to fix.
 * `row`: side by side with a short name, for the phone's top bar. */
export function PracticeButtons({ row = false, className = '' }: { row?: boolean; className?: string }) {
  const hasDone = useProgress((s) => Object.keys(s.lessons).length > 0);
  const count = useProgress((s) => openMistakes(s.mistakes).length);
  if (!hasDone && count === 0) return null;
  const short = row && hasDone;
  // Two buttons in a row leave no room for the icons on the narrowest phones.
  const icon = row ? 'mr-2 max-[359px]:hidden' : 'mr-2';
  return (
    <div className={`${row ? 'flex' : 'grid'} gap-2 ${className}`}>
      {hasDone && (
        <button type="button" onClick={() => navigate('practice')} className={`btn border-amber-500 bg-amber-400 py-2 text-white ${row ? 'flex-1 px-2 max-[359px]:text-sm' : 'w-full'}`}>
          <Icon name="dumbbell" size={22} className={icon} /> Тренировка
        </button>
      )}
      {count > 0 && (
        <button
          type="button"
          onClick={() => navigate('mistakes')}
          aria-label={`Работа над ошибками: ${count}`}
          className={`btn border-amber-400 bg-surface py-2 text-amber-600 ${row ? 'flex-1 px-2 max-[359px]:text-sm' : 'w-full whitespace-nowrap px-1 text-xs tracking-normal'}`}
        >
          <Icon name="repeat" size={row ? 20 : 18} className={icon} /> {short ? 'Ошибки' : 'Работа над ошибками'}
          <span className="ml-2 rounded-full bg-amber-400 px-1.5 text-sm text-white">{count}</span>
        </button>
      )}
    </div>
  );
}
