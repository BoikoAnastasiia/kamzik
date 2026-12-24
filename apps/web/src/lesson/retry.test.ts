import { expect, test } from 'vitest';
import { keepRight } from './retry';

const tiles = ['Vezmem', 'si', 'dva', 'kúsky', 'dve', 'kusky', 'sa'];
const accepted = ['Vezmem si dva kúsky.', 'Vezmem dva kúsky.'];
/** The next start as words, "_" for an empty place. */
const next = (words: string, texts = accepted) =>
  keepRight(tiles, words.split(' ').map((w) => String(tiles.indexOf(w))), texts)
    ?.map((i) => tiles[Number(i)] ?? '_')
    .join(' ');

test('one wrong word: its place is empty, the rest stays', () => expect(next('Vezmem si dve kúsky')).toBe('Vezmem si _ kúsky'));
test('a wrong accent counts as a wrong word', () => expect(next('Vezmem si dva kusky')).toBe('Vezmem si dva _'));
test('a forgotten word gets an empty place where it belongs', () =>
  expect(next('Vezmem si kúsky', accepted.slice(0, 1))).toBe('Vezmem si _ kúsky'));
test('an extra word is dropped', () => expect(next('Vezmem si sa dve kúsky')).toBe('Vezmem si _ kúsky'));
test('two wrong words: two empty places', () => expect(next('Vezmem si dve kusky', accepted.slice(0, 1))).toBe('Vezmem si _ _'));
test('mostly wrong: from the start', () => expect(next('sa dve kusky')).toBeUndefined());
test('the learner’s own word order is kept', () => expect(next('dve kúsky si Vezmem', accepted.slice(0, 1))).toBe('_ kúsky si Vezmem'));
test('empty places left from the last try are not words', () =>
  expect(keepRight(tiles, ['0', '1', '-1', '5'], accepted.slice(0, 1))).toEqual(['0', '1', '-1', '-2']));
