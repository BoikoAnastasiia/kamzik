import { expect, test } from 'vitest';
import { doneLessons, nextLesson } from './nextLesson';

const ids = ['a', 'b', 'c', 'd'];
const next = (...done: string[]) => nextLesson(ids, (id) => done.includes(id));

test('nothing done: the first lesson', () => expect(next()).toBe('a'));
test('goes on after the finished ones', () => expect(next('a', 'b')).toBe('c'));
test('a skipped lesson does not pull back', () => expect(next('b', 'c')).toBe('d'));
test('the end reached: back to the skipped one', () => expect(next('a', 'c', 'd')).toBe('b'));
test('all done: none', () => expect(next(...ids)).toBeUndefined());

const units = [
  { lessons: [{ id: 'a1', icon: 'lesson' }, { id: 'a2', icon: 'dialog' }, { id: 'aEnd', icon: 'trophy' }] },
  { lessons: [{ id: 'b1', icon: 'lesson' }, { id: 'bEnd', icon: 'trophy' }] },
];
test('the final lesson counts its whole unit as done, and only that unit', () =>
  expect([...doneLessons(units, { aEnd: {} })]).toEqual(['a1', 'a2', 'aEnd']));
test('without the final only finished lessons count', () =>
  expect([...doneLessons(units, { a2: {}, b1: {}, 'old-lesson': {} })]).toEqual(['a2', 'b1']));
