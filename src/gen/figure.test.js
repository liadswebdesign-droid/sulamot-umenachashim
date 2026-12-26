import fs from 'node:fs';
import { h } from 'preact';
import { describe, expect, it } from 'vitest';
import { Figure } from './Figure.jsx';
import { CODES, generate, LEVELS } from './index.js';
import { toHtml } from './to-html.js';

describe.each(CODES)('drawing %s', (code) => {
  it('is clean, labelled in Hebrew and large enough on a phone of 320 pixels', () => {
    for (const level of LEVELS) for (let seed = 0; seed < 60; seed++) {
      const item = generate(code, level, seed);
      const right = item.answerType === 'choice' ? item.options[item.answer] : item.answer;
      const pictures = [toHtml(h(Figure, { figure: item.figure })), toHtml(h(Figure, { figure: item.figure, reveal: right })), ...(item.options || []).map((figure) => toHtml(h(Figure, { figure })))];
      for (const svg of pictures) {
        expect(svg).not.toMatch(/undefined|NaN|\[object|="null"/);
        expect(svg).toMatch(/^<svg [^>]*role="img" aria-label="[^"]*[א-ת][^"]*"/);
        expect(svg.replace(/var\(--[a-z]+, #[0-9A-F]{6}\)/g, '')).not.toMatch(/#[0-9A-Fa-f]{3,6}/); // colours through variables only
        const width = Number(svg.match(/viewBox="0 0 ([\d.]+)/)[1]);
        for (const [, size] of svg.matchAll(/font-size="([\d.]+)"/g)) expect((size * 288) / width).toBeGreaterThanOrEqual(16);
      }
      expect(pictures[0]).toContain('>?</text>');
      expect(pictures[1]).not.toContain('>?</text>');
      if (typeof right === 'number') expect(pictures[1]).toContain(`>${right}</text>`);
    }
  }, 60000);
});

// The palette may change (it is meant to). These are the properties the figures rely on, whatever the hues are.
const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
const lightness = (hex) => { const y = luminance(hex); return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function problems(c) {
  const out = [];
  for (const name of ['mustard', 'brick', 'leaf']) { // the flat fill of a shape, against the empty fill and the dark stripes
    if (lightness(c.paper) - lightness(c[name]) < 12) out.push(`${name} is too close to paper`);
    if (lightness(c[name]) - lightness(c.ink) < 20) out.push(`${name} is too close to ink`);
  }
  for (const name of ['paper', 'mustard', 'mint', 'blush']) if (contrast(c.ink, c[name]) < 4.5) out.push(`numbers on ${name} are hard to read`);
  for (const [frame, name] of [['blush', 'brick'], ['mint', 'leaf'], ['mint', 'mustard']]) if (lightness(c[frame]) - lightness(c[name]) < 6) out.push(`${name} disappears on ${frame}`);
  return out;
}
const NAMES = ['ink', 'paper', 'mustard', 'brick', 'blush', 'leaf', 'mint'];
const pick = (find) => Object.fromEntries(NAMES.map((n) => [n, find(n)]));
const token = (css, name) => { // follows an alias such as --leaf: var(--sky)
  const value = css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
  const alias = value?.match(/^var\(--([a-z-]+)\)$/);
  return alias ? token(css, alias[1]) : value;
};
describe('the palette keeps the fills apart, also in grey', () => {
  const read = (file) => (fs.existsSync(new URL(file, import.meta.url)) ? fs.readFileSync(new URL(file, import.meta.url), 'utf8') : null);
  it('fallback colours of Figure.jsx', () => {
    expect(problems(pick((n) => read('./Figure.jsx').match(new RegExp(`var\\(--${n}, (#[0-9A-F]{6})\\)`))[1]))).toEqual([]);
  });
  const tokens = read('../tokens.css');
  it.skipIf(!tokens)('src/tokens.css', () => {
    expect(problems(pick((n) => token(tokens, n)))).toEqual([]);
  });
  it('a pale sky blue as a flat fill, or a plum as dark as the ink, is refused', () => {
    const good = { ink: '#3B2140', paper: '#FFF7E8', mustard: '#E3A83B', brick: '#9A4F86', blush: '#E9B7C4', leaf: '#6FA9CF', mint: '#C4DDEB' }; // felt: plum, mustard, sky blue, cream
    expect(problems(good)).toEqual([]);
    expect(problems({ ...good, leaf: '#EAF4FA' })).toEqual(['leaf is too close to paper', 'leaf disappears on mint']);
    expect(problems({ ...good, brick: '#4E2A50' })).toEqual(['brick is too close to ink']);
  });
});

it('bad arguments are refused', () => {
  expect(() => generate('zz', 1, 1)).toThrow();
  expect(() => generate('mx', 4, 1)).toThrow();
  expect(() => generate('mx', 1, 1.5)).toThrow();
});
