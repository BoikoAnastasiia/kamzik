// 20 achievements in 7 families. Every badge of a family looks the same; only
// the number on the ribbon changes. Pictures: components/Badge.tsx.
import { ACHIEVEMENTS, earnedIds, familyValues, type Achievement } from './earned';
import { useProgress, useStreak } from './store';

export { ACHIEVEMENTS, type Achievement };

export type Family = 'gerlach' | 'slovak' | 'halusky' | 'kofola' | 'makcen' | 'cicmany' | 'kroj';

export interface FamilyInfo {
  id: Family;
  /** Slovak name on the card. */
  name: string;
  /** What you count, for 1 / 2–4 / 5+, e.g. ["день подряд", "дня подряд", "дней подряд"]. */
  units: [string, string, string];
  /** A short line about the picture: a little fact about Slovakia. */
  about: string;
}

export const FAMILIES: FamilyInfo[] = [
  {
    id: 'gerlach',
    name: 'Výstup na Gerlach',
    units: ['день подряд', 'дня подряд', 'дней подряд'],
    about: 'Gerlachovský štít (2655 м) — самая высокая вершина Татр. Каждый день занятий — шаг к вершине.',
  },
  {
    id: 'slovak',
    name: 'Pravý Slovák',
    units: ['урок подряд без ошибок', 'урока подряд без ошибок', 'уроков подряд без ошибок'],
    about: 'Двойной крест на трёх холмах — герб Словакии. Пройти уроки подряд без единой ошибки может только настоящий словак.',
  },
  {
    id: 'halusky',
    name: 'Bryndzové halušky',
    units: ['выученное слово', 'выученных слова', 'выученных слов'],
    about: 'Галушки с брынзой — главное блюдо Словакии. Каждое слово — ещё одна галушка в котелке.',
  },
  {
    id: 'kofola',
    name: 'Kofola',
    units: ['XP', 'XP', 'XP'],
    about: 'Kofola — словацко-чешская кола с 1960 года. В пабах её наливают из крана в пол-литровую кружку, как пиво.',
  },
  {
    id: 'makcen',
    name: 'Mäkčeň',
    units: ['ответ подряд без ошибок в диакритике', 'ответа подряд без ошибок в диакритике', 'ответов подряд без ошибок в диакритике'],
    about: 'Mäkčeň (ˇ) — «смягчитель»: č, š, ž, ď, ľ. Одна галочка меняет слово: koš — корзина, kos — дрозд.',
  },
  {
    id: 'cicmany',
    name: 'Čičmany',
    units: ['падеж подряд без ошибок', 'падежа подряд без ошибок', 'падежей подряд без ошибок'],
    about: 'Čičmany — деревня с тёмными деревянными домами в белых узорах. Окончания — тоже узор, который надо выучить.',
  },
  {
    id: 'kroj',
    name: 'Kroj',
    units: ['прилагательное подряд без ошибок', 'прилагательных подряд без ошибок', 'прилагательных подряд без ошибок'],
    about: 'Kroj — народный костюм с вышивкой. Прилагательные украшают слова, как вышивка — kroj.',
  },
];

export const familyOf = (f: Family) => FAMILIES.find((x) => x.id === f)!;

/** Current value per family, for the progress bars (a broken streak is 0). */
export function useFamilyValues(): Record<Family, number> {
  const streak = useStreak();
  const values = familyValues(useProgress());
  return { ...values, gerlach: streak.count };
}

/** Earned badges, easiest first within a family. */
export function useEarned(): Achievement[] {
  const ids = earnedIds(useProgress());
  return ACHIEVEMENTS.filter((a) => ids.includes(a.id));
}

/** "3 дня подряд", "25 падежей подряд без ошибок". */
export function goalText(f: Family, n: number): string {
  const [one, few, many] = familyOf(f).units;
  const d = n % 10, dd = n % 100;
  const unit = d === 1 && dd !== 11 ? one : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? few : many;
  return `${n.toLocaleString('ru-RU')} ${unit}`;
}
