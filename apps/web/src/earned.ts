// Which badges are earned. An earned badge stays forever: a missed day or a
// forgotten word lowers the current number, but not the list saved here.
import type { Family } from './achievements';
import type { ProgressData } from './store';

export interface Achievement {
  id: string;
  family: Family;
  goal: number;
}

const tiers: [Family, number[]][] = [
  ['gerlach', [3, 7, 30, 100]],
  ['slovak', [3, 5, 10]],
  ['halusky', [50, 100, 250, 500]],
  ['kofola', [1000, 2500, 5000]],
  ['makcen', [10, 25]],
  ['cicmany', [10, 25]],
  ['kroj', [10, 25]],
];

export const ACHIEVEMENTS: Achievement[] = tiers.flatMap(([family, goals]) =>
  goals.map((goal) => ({ id: `${family}-${goal}`, family, goal })),
);

type Counted = Pick<ProgressData, 'streak' | 'xp' | 'words'>;

/**
 * Value per family from saved data. Best-ever streaks of perfect lessons, diacritics,
 * cases and adjectives are not counted yet (0): that comes with the next step.
 */
export function familyValues(s: Counted): Record<Family, number> {
  const words = Object.values(s.words).filter((w) => w.level >= 1).length;
  return { gerlach: s.streak.count, slovak: 0, halusky: words, kofola: s.xp, makcen: 0, cicmany: 0, kroj: 0 };
}

/**
 * Saved badges plus those the data has reached. The saved streak count is the
 * last one, even if it is broken by now, so its badges count too.
 */
export function earnedIds(s: Counted & { earned?: string[] }): string[] {
  const values = familyValues(s);
  const reached = ACHIEVEMENTS.filter((a) => values[a.family] >= a.goal).map((a) => a.id);
  return [...new Set([...(s.earned ?? []), ...reached])];
}
