import { expect, test } from 'vitest';
import { nextLesson } from './nextLesson';

const ids = ['a', 'b', 'c', 'd'];
const next = (...done: string[]) => nextLesson(ids, (id) => done.includes(id));

test('nothing done: the first lesson', () => expect(next()).toBe('a'));
test('goes on after the finished ones', () => expect(next('a', 'b')).toBe('c'));
test('a skipped lesson does not pull back', () => expect(next('b', 'c')).toBe('d'));
test('the end reached: back to the skipped one', () => expect(next('a', 'c', 'd')).toBe('b'));
test('all done: none', () => expect(next(...ids)).toBeUndefined());
