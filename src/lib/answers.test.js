import { describe, expect, it } from 'vitest';
import { check, parseNumber, plain, sameWord, trapIndex } from './answers.js';

const text = (answer, accept, more = {}) => ({ answerType: 'text', type: 'riddle', answer, accept, ...more });

describe('text answers', () => {
  it('ignores spaces, maqaf, quotes, geresh, nikud, final letters and a leading ה', () => {
    for (const [a, b] of [['בית ספר', ' בית־ספר '], ['צה"ל', 'צהל'], ['צ׳ק', 'צק'], ['שָׁלוֹם', 'שלומ'], ['פרפר', 'הפרפר'], ['הירח', 'ירח'], ['ימי השבוע', 'ימי-השבוע']]) expect(sameWord(a, b), `${a} = ${b}`).toBe(true);
    for (const [a, b] of [['פרפר', 'פרפרת'], ['ה', ''], ['א', 'הא'], ['כלב', 'חתול']]) expect(sameWord(a, b), `${a} ≠ ${b}`).toBe(false);
  });
  it('knows right, trap, almost, wrong and empty', () => {
    const x = text('מטרייה', ['מטריה'], { trap: 'מעיל' });
    expect(check(x, 'המטרייה')).toBe('right');
    expect(check(x, 'מטריה')).toBe('right');
    expect(check(x, 'מעיל')).toBe('trap');
    expect(check(x, 'מטריות')).toBe('wrong');
    expect(check(x, 'מטריינ')).toBe('almost');
    expect(check(x, ' ? ')).toBe('empty');
  });
  it('takes a single letter, and is strict where letters are the riddle', () => {
    expect(check(text('ש'), "ש'")).toBe('right');
    expect(check(text('ש'), 'ס')).toBe('wrong');
    expect(check(text('ספרים', [], { type: 'anagram' }), 'ספריס')).toBe('wrong');
  });
});

describe('numbers', () => {
  it('reads thousands, decimals and signs', () => {
    for (const [s, n] of [['15,000', 15000], ['15000', 15000], ['3.5', 3.5], ['3,5', 3.5], ['12.50', 12.5], ['-4', -4], ['0', 0], [' 7 ', 7], ['1234567890', 1234567890]]) expect(parseNumber(s), s).toBe(n);
    for (const s of ['', '.', 'שבע', '1.2.3']) expect(parseNumber(s), s).toBe(null);
  });
  it('compares by value', () => {
    const x = { answerType: 'number', answer: 0, trap: 12.5 };
    expect(check(x, '0')).toBe('right');
    expect(check(x, '12.50')).toBe('trap');
    expect(check(x, '1')).toBe('wrong');
    expect(check(x, '')).toBe('empty');
  });
});

describe('choices', () => {
  const x = { answerType: 'choice', options: ['0', '1', '2'], answer: 0, trap: '2' };
  it('compares by index, never by truthiness', () => {
    expect([0, 1, 2].map((i) => check(x, i))).toEqual(['right', 'wrong', 'trap']);
    expect([undefined, null, '0', 3, -1].map((i) => check(x, i))).toEqual(Array(5).fill('empty'));
    expect(trapIndex(x)).toBe(2);
    expect(trapIndex({ options: ['א'] })).toBe(-1);
  });
});
it('plain keeps Latin words comparable', () => expect(plain('WiFi!')).toBe('wifi'));
