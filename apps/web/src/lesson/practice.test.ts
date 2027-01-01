import type { Exercise } from '@sk/shared';
import { expect, test } from 'vitest';
import { mixPractice, pickLessons, pickMistakes } from './practice';

const ex = (lesson: string, n: number, word = `${lesson}-${n}`) =>
  ({ id: `${lesson}:mc-${n}`, type: 'multiple_choice', words: [word], prompt: `${lesson} ${n}`, options: ['a', 'b', 'c'] }) as unknown as Exercise;
const many = (lesson: string) => Array.from({ length: 20 }, (_, n) => ex(lesson, n));
const unit = (e: Exercise) => e.id.split(':')[0].replace(/-[^-]+$/, '');

test('opens lessons of every unit with a finished lesson', () => {
  const ids = pickLessons(['s1-1-1', 's1-1-2', 's1-1-3', 's1-2-dialog', 's2-1-review'], Math.random);
  expect(new Set(ids.map((id) => id.replace(/-[^-]+$/, '')))).toEqual(new Set(['s1-1', 's1-2', 's2-1']));
  expect(ids).toHaveLength(4);
});

test('spreads the session over all units, whatever is due', () => {
  const lessons = ['s1-1-1', 's1-2-1', 's1-3-1', 's1-4-1', 's1-5-1'];
  const due = new Set(many('s1-1-1').flatMap((e) => e.words));
  const mix = mixPractice(new Map(lessons.map((l) => [l, many(l)])), due, Math.random);
  expect(mix).toHaveLength(15);
  // 5 due + 2 of each unit
  expect(mix.filter((e) => unit(e) === 's1-1')).toHaveLength(7);
  for (const u of ['s1-2', 's1-3', 's1-4', 's1-5']) expect(mix.filter((e) => unit(e) === u)).toHaveLength(2);
});

test('the same task from a lesson and its review comes once', () => {
  const a = ex('s1-1-1', 1);
  const b = { ...a, id: 's1-1-review:mc-1', options: ['c', 'a', 'b'] } as Exercise;
  expect(mixPractice(new Map([['s1-1-1', [a]], ['s1-1-review', [b]]]), new Set(), Math.random)).toHaveLength(1);
});

test('mistakes: one copy of the same task, gone exercises are closed, lessons that did not load are kept', () => {
  const a = ex('s1-1-1', 1);
  const copy = { ...a, id: 's1-1-review:mc-1', options: ['c', 'a', 'b'] } as Exercise;
  const b = ex('s1-1-1', 2);
  const lessons = new Map<string, Exercise[] | null>([['s1-1-1', [a, b]], ['s1-1-review', [copy]], ['s1-2-1', null]]);
  const r = pickMistakes([b.id, a.id, copy.id, 's1-1-1:gone', 's1-2-1:mc-1'], lessons);
  expect(r.exercises).toEqual([b, a]);
  expect(r.closed).toEqual([copy.id, 's1-1-1:gone']);
});
