import { describe, expect, it } from 'vitest';
import type { ProgressData } from '../store';
import { mergeProgress } from './merge';

const base: ProgressData = {
  xp: 0,
  dailyGoal: 30,
  todayXp: { day: '2026-12-20', xp: 0 },
  streak: { count: 0, lastDay: null },
  lessons: {},
  words: {},
  extraAnswers: {},
  earned: [],
  mistakes: {},
  updatedAt: 0,
};
const p = (x: Partial<ProgressData>): ProgressData => ({ ...base, ...x });

describe('mergeProgress', () => {
  it('joins lessons done on different devices', () => {
    const phone = p({ lessons: { 'a2-1-1': { completedAt: '2026-12-20T10:00', times: 1, bestAccuracy: 0.8 } } });
    const laptop = p({
      lessons: {
        'a2-1-1': { completedAt: '2026-12-21T10:00', times: 2, bestAccuracy: 0.7 },
        'a2-1-2': { completedAt: '2026-12-21T11:00', times: 1, bestAccuracy: 1 },
      },
    });
    const m = mergeProgress(phone, laptop);
    expect(m.lessons['a2-1-1']).toEqual({ completedAt: '2026-12-21T10:00', times: 2, bestAccuracy: 0.8 });
    expect(m.lessons['a2-1-2'].bestAccuracy).toBe(1);
  });

  it('keeps the most recent practice of each word', () => {
    const a = p({ words: { káva: { level: 3, due: 100, lessonId: 'x', at: 10 } } });
    const b = p({ words: { káva: { level: 0, due: 50, lessonId: 'x', at: 20 }, čaj: { level: 1, due: 1, lessonId: 'y', at: 1 } } });
    const m = mergeProgress(a, b);
    expect(m.words['káva'].level).toBe(0);
    expect(Object.keys(m.words)).toEqual(['káva', 'čaj']);
  });

  it('joins extra answers without duplicates', () => {
    const m = mergeProgress(p({ extraAnswers: { e1: ['a', 'b'] } }), p({ extraAnswers: { e1: ['b', 'c'], e2: ['d'] } }));
    expect(m.extraAnswers).toEqual({ e1: ['a', 'b', 'c'], e2: ['d'] });
  });

  it('takes the later day for today’s XP and streak, the larger total XP, and the newer goal', () => {
    const a = p({ xp: 100, todayXp: { day: '2026-12-21', xp: 20 }, streak: { count: 5, lastDay: '2026-12-21' }, dailyGoal: 50, updatedAt: 5 });
    const b = p({ xp: 80, todayXp: { day: '2026-12-20', xp: 40 }, streak: { count: 9, lastDay: '2026-12-20' }, dailyGoal: 10, updatedAt: 9 });
    const m = mergeProgress(a, b);
    expect(m.xp).toBe(100);
    expect(m.todayXp).toEqual({ day: '2026-12-21', xp: 20 });
    expect(m.streak).toEqual({ count: 5, lastDay: '2026-12-21' });
    expect(m.dailyGoal).toBe(10);
    expect(m.updatedAt).toBe(9);
  });

  it('keeps badges earned on either device, also those of a broken streak', () => {
    const phone = p({ streak: { count: 1, lastDay: '2026-12-21' }, earned: ['kofola-1000'] });
    const laptop = p({ streak: { count: 7, lastDay: '2026-12-15' } });
    expect(mergeProgress(phone, laptop).earned.sort()).toEqual(['gerlach-3', 'gerlach-7', 'kofola-1000']);
  });

  it('accepts a server copy saved before badges were stored', () => {
    const { earned: _, ...old } = p({ xp: 1200 });
    expect(mergeProgress(p({}), old as ProgressData).earned).toEqual(['kofola-1000']);
  });

  it('a mistake fixed on one device does not come back from the other', () => {
    const phone = p({ mistakes: { x: { open: false, at: 9 }, y: { open: true, at: 3 } } });
    const laptop = p({ mistakes: { x: { open: true, at: 5 }, z: { open: true, at: 4 } } });
    for (const m of [mergeProgress(phone, laptop), mergeProgress(laptop, phone)])
      expect(m.mistakes).toEqual({ x: { open: false, at: 9 }, y: { open: true, at: 3 }, z: { open: true, at: 4 } });
  });

  it('accepts a server copy saved before mistakes were stored', () => {
    const { mistakes: _, ...old } = p({});
    const mine = { x: { open: true, at: 1 } };
    expect(mergeProgress(p({ mistakes: mine }), old as ProgressData).mistakes).toEqual(mine);
    expect(mergeProgress(old as ProgressData, p({ mistakes: mine })).mistakes).toEqual(mine);
  });

  it('is the same in both directions for lessons, words and answers', () => {
    const a = p({ extraAnswers: { e: ['x'] }, words: { a: { level: 1, due: 1, lessonId: 'l', at: 3 } } });
    const b = p({ extraAnswers: { e: ['y'] }, words: { a: { level: 2, due: 1, lessonId: 'l', at: 4 } } });
    expect(mergeProgress(a, b).words).toEqual(mergeProgress(b, a).words);
    expect(new Set(mergeProgress(a, b).extraAnswers.e)).toEqual(new Set(mergeProgress(b, a).extraAnswers.e));
  });
});
