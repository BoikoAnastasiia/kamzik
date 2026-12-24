import type { Exercise } from '@sk/shared';
import { beforeEach, expect, test, vi } from 'vitest';
import { clearSession, loadSession, saveSession, type LessonSession } from './session';

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
});

const session: LessonSession = {
  id: 's1-1-1',
  total: 12,
  queue: [{ id: 's1-1-1:5' } as Exercise],
  step: 7,
  answer: ['2', '0'],
  fb: { verdict: 'wrong', correctText: 'V pohode.' },
  mistakes: ['s1-1-1:5'],
  seen: ['s1-1-1:5'],
  accentSlips: [],
};

test('a reload brings back the same step, answer and feedback', () => {
  saveSession(session);
  expect(loadSession('s1-1-1')).toEqual(session);
});

test('another lesson does not pick it up', () => {
  saveSession(session);
  expect(loadSession('s1-1-2')).toBeNull();
});

test('a finished or left lesson starts from the beginning', () => {
  saveSession(session);
  clearSession();
  expect(loadSession('s1-1-1')).toBeNull();
});
