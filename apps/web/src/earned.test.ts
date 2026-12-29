import { afterEach, describe, expect, it, vi } from 'vitest';
import { earnedIds } from './earned';
import { today, useProgress } from './store';

const DAY = 24 * 60 * 60 * 1000;
const word = (level: number) => ({ level, due: 0, lessonId: 'l', at: 0 });

afterEach(() => vi.useRealTimers());

describe('earned badges', () => {
  it('keeps the streak badge after a missed day', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 20, 12) });
    useProgress.setState({ streak: { count: 3, lastDay: today(new Date(Date.now() - 3 * DAY)) }, earned: [], words: {}, xp: 0 });
    expect(earnedIds(useProgress.getState())).toEqual(['gerlach-3']);
    useProgress.getState().finishSession({ xp: 10, accuracy: 1 });
    expect(useProgress.getState().streak.count).toBe(1);
    expect(earnedIds(useProgress.getState())).toEqual(['gerlach-3']);
  });

  it('keeps the word badge after a mistake', () => {
    const words = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`w${i}`, word(1)]));
    useProgress.setState({ streak: { count: 0, lastDay: null }, earned: [], words, xp: 0 });
    useProgress.getState().recordWords(['w0'], 'l', false);
    expect(earnedIds(useProgress.getState())).toEqual(['halusky-50']);
  });
});
