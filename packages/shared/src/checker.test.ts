import { describe, expect, it } from 'vitest';
import { checkAnswer, diffWords, stripAccents, words } from './checker';

describe('words', () => {
  it('lowercases and drops punctuation', () => {
    expect(words('Ahoj, ako sa máš?')).toEqual(['ahoj', 'ako', 'sa', 'máš']);
  });
  it('ignores extra spaces and Slovak/Russian quotes and dashes', () => {
    expect(words('  „Dobrý   deň!“ — povedal. ')).toEqual(['dobrý', 'deň', 'povedal']);
    expect(words('Как сказать «спасибо»?')).toEqual(['как', 'сказать', 'спасибо']);
  });
  it('keeps hyphenated words whole', () => {
    expect(words('Píšem e-mail.')).toEqual(['píšem', 'e-mail']);
    expect(words('Веб-камера не работает')).toEqual(['веб-камера', 'не', 'работает']);
  });
  it('treats ё as е', () => {
    expect(words('Ещё')).toEqual(words('еще'));
  });
  it('makes decomposed accents equal to composed ones', () => {
    expect(words('ka\u0301vu')).toEqual(['kávu']);
  });
});

describe('stripAccents', () => {
  it('removes every Slovak mark', () => {
    expect(stripAccents('áäčďéíĺľňóôŕšťúýž')).toBe('aacdeillnoorstuyz');
  });
});

describe('checkAnswer: correct answers', () => {
  const accepted = ['Píšem e-mail kamarátke.', 'Kamarátke píšem e-mail.'];

  it('accepts an exact match', () => {
    expect(checkAnswer('Píšem e-mail kamarátke.', accepted)).toMatchObject({ verdict: 'correct', reordered: false });
  });
  it('never cares about case or punctuation', () => {
    expect(checkAnswer('píšem E-MAIL kamarátke', accepted).verdict).toBe('correct');
    expect(checkAnswer('Píšem, e-mail kamarátke!!!', accepted).verdict).toBe('correct');
  });
  it('accepts any listed alternative', () => {
    expect(checkAnswer('kamarátke píšem e-mail', accepted)).toMatchObject({
      verdict: 'correct',
      matched: 'Kamarátke píšem e-mail.',
      reordered: false,
    });
  });
  it('accepts the same words in another order', () => {
    expect(checkAnswer('E-mail píšem kamarátke', accepted)).toMatchObject({ verdict: 'correct', reordered: true });
  });
  it('accepts Russian with ё written as е', () => {
    expect(checkAnswer('Он ещё не пришёл', ['Он ещё не пришёл.']).verdict).toBe('correct');
    expect(checkAnswer('он еще не пришел', ['Он ещё не пришёл.']).verdict).toBe('correct');
  });
});

describe('checkAnswer: accent mistakes', () => {
  it('marks a missing accent as a mistake and names the word', () => {
    const r = checkAnswer('Moja lektorka je z Ameriky a pise mi', ['Moja lektorka je z Ameriky a píše mi.']);
    expect(r.verdict).toBe('accents');
    if (r.verdict === 'correct') throw new Error();
    expect(r.diff.filter((p) => p.kind === 'accent')).toEqual([{ kind: 'accent', got: 'pise', expected: 'píše' }]);
  });
  it('catches mixed-up marks, not only missing ones (ä/á, ô/ó, ľ/ĺ)', () => {
    expect(checkAnswer('pát', ['päť']).verdict).toBe('accents');
    expect(checkAnswer('móžem', ['môžem']).verdict).toBe('accents');
    expect(checkAnswer('dĺhý', ['dlhý']).verdict).toBe('accents');
  });
  it('flags deti for detí: same letters, different word', () => {
    expect(checkAnswer('Päť deti sa hrá v parku', ['Päť detí sa hrá v parku.']).verdict).toBe('accents');
  });
  it('still names the accent word when the order is also different', () => {
    const r = checkAnswer('kamaratke pisem e-mail', ['Píšem e-mail kamarátke.']);
    expect(r.verdict).toBe('accents');
    if (r.verdict === 'correct') throw new Error();
    expect(r.diff).toEqual([
      { kind: 'accent', got: 'kamaratke', expected: 'kamarátke' },
      { kind: 'accent', got: 'pisem', expected: 'píšem' },
      { kind: 'ok', word: 'e-mail' },
    ]);
  });
  it('a single-word gap with a wrong accent', () => {
    expect(checkAnswer('Ameríky', ['Ameriky']).verdict).toBe('accents');
  });
});

describe('checkAnswer: wrong answers', () => {
  it('a different form of the word is wrong (káva for kávu)', () => {
    const r = checkAnswer('Pijem káva', ['Pijem kávu.']);
    expect(r.verdict).toBe('wrong');
    if (r.verdict === 'correct') throw new Error();
    expect(r.diff).toEqual([
      { kind: 'ok', word: 'pijem' },
      { kind: 'wrong', got: 'káva', expected: 'kávu' },
    ]);
  });
  it('a missing word is wrong and shown as missing', () => {
    const r = checkAnswer('Moja lektorka z Ameriky', ['Moja lektorka je z Ameriky.']);
    expect(r.verdict).toBe('wrong');
    if (r.verdict === 'correct') throw new Error();
    expect(r.diff).toContainEqual({ kind: 'missing', expected: 'je' });
  });
  it('an extra word is wrong and shown as extra', () => {
    const r = checkAnswer('Ja ja píšem', ['Ja píšem.']);
    expect(r.verdict).toBe('wrong');
    if (r.verdict === 'correct') throw new Error();
    expect(r.diff.filter((p) => p.kind === 'extra')).toHaveLength(1);
  });
  it('an empty answer is wrong', () => {
    expect(checkAnswer('', ['Áno.']).verdict).toBe('wrong');
    expect(checkAnswer(' ?! ', ['Áno.']).verdict).toBe('wrong');
  });
  it('shows the closest accepted answer, not just the first', () => {
    const r = checkAnswer('Kamarátke píšem list', ['Píšem e-mail kamarátke.', 'Kamarátke píšem e-mail.']);
    expect(r.matched).toBe('Kamarátke píšem e-mail.');
  });
  it('an accent slip counts less than a wrong word when picking the closest', () => {
    const r = checkAnswer('Dostala som zlavu na listok', [
      'Dostal som zľavu na lístok.',
      'Dostala som zľavu na lístok.',
    ]);
    expect(r).toMatchObject({ verdict: 'accents', matched: 'Dostala som zľavu na lístok.' });
  });
  it('the order rule never turns different words into a correct answer', () => {
    expect(checkAnswer('kávu pijem nie', ['Nepijem kávu.']).verdict).toBe('wrong');
  });
  it('throws without accepted answers', () => {
    expect(() => checkAnswer('x', [])).toThrow();
  });
});

describe('diffWords', () => {
  it('marks everything ok for identical input', () => {
    expect(diffWords(['a', 'b'], ['a', 'b'])).toEqual([
      { kind: 'ok', word: 'a' },
      { kind: 'ok', word: 'b' },
    ]);
  });
  it('lists all expected words as missing for empty input', () => {
    expect(diffWords([], ['áno'])).toEqual([{ kind: 'missing', expected: 'áno' }]);
  });
});
