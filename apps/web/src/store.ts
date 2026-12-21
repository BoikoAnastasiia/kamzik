// Learner progress. Saved in localStorage for now; the C# backend will
// store the same data in MongoDB later.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const DAY = 24 * 60 * 60 * 1000;

/** Local calendar day, e.g. "2026-12-21". */
export function today(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function yesterday(): string {
  return today(new Date(Date.now() - DAY));
}

/** Spaced repetition per word: each correct answer doubles the wait. */
export interface WordStat {
  /** 0 = just learned or just missed. */
  level: number;
  /** When to practise it again (ms). */
  due: number;
  /** A lesson that has exercises for it. */
  lessonId: string;
}

export interface LessonResult {
  completedAt: string;
  times: number;
  bestAccuracy: number;
}

interface ProgressState {
  xp: number;
  dailyGoal: number;
  todayXp: { day: string; xp: number };
  streak: { count: number; lastDay: string | null };
  lessons: Record<string, LessonResult>;
  words: Record<string, WordStat>;
  /** "Мой ответ тоже верный": extra answers per exercise id. */
  extraAnswers: Record<string, string[]>;

  finishSession(r: { lessonId?: string; xp: number; accuracy: number }): void;
  recordWords(words: string[], lessonId: string, firstTryCorrect: boolean): void;
  addExtraAnswer(exerciseId: string, answer: string): void;
  setDailyGoal(xp: number): void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      xp: 0,
      dailyGoal: 30,
      todayXp: { day: today(), xp: 0 },
      streak: { count: 0, lastDay: null },
      lessons: {},
      words: {},
      extraAnswers: {},

      finishSession: ({ lessonId, xp, accuracy }) =>
        set((s) => {
          const day = today();
          const streak =
            s.streak.lastDay === day
              ? s.streak
              : { count: s.streak.lastDay === yesterday() ? s.streak.count + 1 : 1, lastDay: day };
          const lessons = { ...s.lessons };
          if (lessonId) {
            const prev = lessons[lessonId];
            lessons[lessonId] = {
              completedAt: new Date().toISOString(),
              times: (prev?.times ?? 0) + 1,
              bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
            };
          }
          return {
            xp: s.xp + xp,
            todayXp: { day, xp: (s.todayXp.day === day ? s.todayXp.xp : 0) + xp },
            streak,
            lessons,
          };
        }),

      recordWords: (words, lessonId, ok) =>
        set((s) => {
          const next = { ...s.words };
          const now = Date.now();
          for (const w of words) {
            const prev = next[w];
            const level = ok ? Math.min((prev?.level ?? -1) + 1, 8) : 0;
            next[w] = { level, due: now + (ok ? 2 ** level * DAY : 0), lessonId };
          }
          return { words: next };
        }),

      addExtraAnswer: (id, answer) =>
        set((s) => ({ extraAnswers: { ...s.extraAnswers, [id]: [...(s.extraAnswers[id] ?? []), answer] } })),

      setDailyGoal: (dailyGoal) => set({ dailyGoal }),
    }),
    { name: 'sk-progress', version: 1 },
  ),
);

/** XP earned today (0 if the stored day is older). */
export function useTodayXp(): number {
  return useProgress((s) => (s.todayXp.day === today() ? s.todayXp.xp : 0));
}

/** Streak to show: it is broken if the last active day is before yesterday. */
export function useStreak(): { count: number; activeToday: boolean } {
  const { count, lastDay } = useProgress((s) => s.streak);
  const t = today();
  if (lastDay === t) return { count, activeToday: true };
  if (lastDay === yesterday()) return { count, activeToday: false };
  return { count: 0, activeToday: false };
}
