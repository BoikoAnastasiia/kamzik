// Learner progress. Always saved in localStorage; when signed in, also synced
// to the C# API (see sync.ts). Same shape as UserProgress in apps/api.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { earnedIds } from './earned';
import { withAnswer, type Mistakes } from './mistakes';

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
  /** When it was last practised (ms); the newer one wins when two devices merge. */
  at: number;
}

export interface LessonResult {
  completedAt: string;
  times: number;
  bestAccuracy: number;
}

/** The saved data, without the actions. */
export interface ProgressData {
  xp: number;
  dailyGoal: number;
  todayXp: { day: string; xp: number };
  streak: { count: number; lastDay: string | null };
  lessons: Record<string, LessonResult>;
  words: Record<string, WordStat>;
  extraAnswers: Record<string, string[]>;
  /** Badges earned at least once (achievement ids); never removed. */
  earned: string[];
  /** Exercises missed on the first try, by id (see mistakes.ts). */
  mistakes: Mistakes;
  /** Last local change (ms). */
  updatedAt: number;
}

export function dataOf(s: ProgressData): ProgressData {
  const { xp, dailyGoal, todayXp, streak, lessons, words, extraAnswers, earned, mistakes, updatedAt } = s;
  return { xp, dailyGoal, todayXp, streak, lessons, words, extraAnswers, earned, mistakes, updatedAt };
}

interface ProgressState extends ProgressData {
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
  /** A first try of an exercise: a miss opens it in "Работа над ошибками", a right answer closes it. */
  recordAnswer(exerciseId: string, right: boolean): void;
  /** Takes exercises off the list: copies of another one, or gone from their lesson. */
  closeMistakes(exerciseIds: string[]): void;
  addExtraAnswer(exerciseId: string, answer: string): void;
  setDailyGoal(xp: number): void;
  /** Replace everything (after merging with the server). */
  replaceData(d: ProgressData): void;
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
      earned: [],
      mistakes: {},
      updatedAt: 0,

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
          const total = s.xp + xp;
          return {
            xp: total,
            // Before and after: a new streak would hide what the old one had reached.
            earned: earnedIds({ xp: total, streak, words: s.words, earned: earnedIds(s) }),
            todayXp: { day, xp: (s.todayXp.day === day ? s.todayXp.xp : 0) + xp },
            streak,
            lessons,
            updatedAt: Date.now(),
          };
        }),

      recordWords: (words, lessonId, ok) =>
        set((s) => {
          const next = { ...s.words };
          const now = Date.now();
          for (const w of words) {
            const prev = next[w];
            const level = ok ? Math.min((prev?.level ?? -1) + 1, 8) : 0;
            next[w] = { level, due: now + (ok ? 2 ** level * DAY : 0), lessonId, at: now };
          }
          return { words: next, earned: earnedIds({ ...s, words: next, earned: earnedIds(s) }), updatedAt: now };
        }),

      recordAnswer: (id, right) =>
        set((s) => {
          const mistakes = withAnswer(s.mistakes, id, right);
          return mistakes === s.mistakes ? {} : { mistakes, updatedAt: Date.now() };
        }),

      closeMistakes: (ids) =>
        set((s) => (ids.length ? { mistakes: ids.reduce((m, id) => withAnswer(m, id, true), s.mistakes), updatedAt: Date.now() } : {})),

      addExtraAnswer: (id, answer) =>
        set((s) => ({
          extraAnswers: { ...s.extraAnswers, [id]: [...(s.extraAnswers[id] ?? []), answer] },
          updatedAt: Date.now(),
        })),

      setDailyGoal: (dailyGoal) => set({ dailyGoal, updatedAt: Date.now() }),

      replaceData: (d) => set(d),
    }),
    {
      name: 'sk-progress',
      version: 2,
      // v1 had no timestamps: treat old data as "long ago".
      migrate: (old, version) => {
        const s = old as ProgressData;
        if (version < 2) {
          s.updatedAt ??= 0;
          for (const w of Object.values(s.words ?? {})) w.at ??= 0;
        }
        return s as ProgressState;
      },
    },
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
