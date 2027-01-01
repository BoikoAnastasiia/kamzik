import { earnedIds } from '../earned';
import type { ProgressData } from '../store';

/**
 * Combines progress from two devices without losing anything important:
 * finished lessons and extra answers are joined, each word keeps its most
 * recent practice, and totals keep the larger value.
 */
export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  const newer = a.updatedAt >= b.updatedAt ? a : b;

  const lessons = { ...a.lessons };
  for (const [id, r] of Object.entries(b.lessons)) {
    const l = lessons[id];
    lessons[id] = l
      ? {
          completedAt: l.completedAt > r.completedAt ? l.completedAt : r.completedAt,
          times: Math.max(l.times, r.times),
          bestAccuracy: Math.max(l.bestAccuracy, r.bestAccuracy),
        }
      : r;
  }

  const words = { ...a.words };
  for (const [w, stat] of Object.entries(b.words)) {
    if (!words[w] || (stat.at ?? 0) > (words[w].at ?? 0)) words[w] = stat;
  }

  const mistakes = { ...a.mistakes };
  for (const [id, m] of Object.entries(b.mistakes ?? {})) {
    if (!mistakes[id] || m.at > mistakes[id].at) mistakes[id] = m;
  }

  const extraAnswers: Record<string, string[]> = { ...a.extraAnswers };
  for (const [id, list] of Object.entries(b.extraAnswers)) {
    extraAnswers[id] = [...new Set([...(extraAnswers[id] ?? []), ...list])];
  }

  const todayXp =
    a.todayXp.day === b.todayXp.day
      ? { day: a.todayXp.day, xp: Math.max(a.todayXp.xp, b.todayXp.xp) }
      : a.todayXp.day > b.todayXp.day ? a.todayXp : b.todayXp;

  const la = a.streak.lastDay ?? '', lb = b.streak.lastDay ?? '';
  const streak =
    la === lb ? { count: Math.max(a.streak.count, b.streak.count), lastDay: a.streak.lastDay } : la > lb ? a.streak : b.streak;

  return {
    xp: Math.max(a.xp, b.xp),
    dailyGoal: newer.dailyGoal,
    todayXp,
    streak,
    lessons,
    words,
    extraAnswers,
    earned: [...new Set([...earnedIds(a), ...earnedIds(b)])],
    mistakes,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}
