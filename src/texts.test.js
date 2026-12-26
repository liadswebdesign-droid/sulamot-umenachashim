import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEMES } from './lib/board.js';
import { TITLES } from './lib/game.js';
import { KINDS } from './lib/library.js';
import { has, HOST, hostLine, KEYS, STAMPS, t } from './texts.js';

const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.name === 'gen' ? [] : f.isDirectory() ? files(path.join(d, f.name)) : /\.jsx?$/.test(f.name) && !/test/.test(f.name) ? [path.join(d, f.name)] : []));
const code = files(import.meta.dirname).filter((f) => !f.endsWith('texts.js')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const every = [...KEYS.map((k) => t(k)), ...STAMPS, ...Object.values(HOST).flatMap((x) => [...x.m, ...x.f])];

describe('the host speaks as he and as she', () => {
  it('every line exists in both forms, with the same blanks', () => {
    for (const [k, { m, f }] of Object.entries(HOST)) {
      expect(m.length, k).toBeGreaterThan(0);
      expect(f.length, k).toBe(m.length);
      m.forEach((s, i) => { expect(s && f[i], `${k} ${i}`).toBeTruthy(); expect((s.match(/\{\w+\}/g) || []).join()).toBe((f[i].match(/\{\w+\}/g) || []).join()); });
      expect(hostLine(k, 'f', 1 + m.length)).toBe(f[1 % m.length]);
    }
  });
  it('she never speaks as a man', () => {
    for (const [k, { f }] of Object.entries(HOST)) for (const s of f) expect(/(^|[^א-ת])(אני (לא )?(יודע|אומר|מספר|מחזיק|סופר|מתפטר|צריך|מנחש|זז|לוחץ|קורא|מתחיל))(?![א-ת])/.test(s), `${k}: ${s}`).toBe(false);
  });
});
it('every text the code asks for exists', () => {
  const asked = [...code.matchAll(/(?<![\w.])t\('([\w.]+)'/g)].map((m) => m[1]);
  expect(asked.length).toBeGreaterThan(40);
  for (const k of asked) expect(has(k), k).toBe(true);
  for (const k of [...KINDS.map((x) => `kind.${x}`), ...THEMES.map((x) => `theme.${x}`), ...TITLES.map((_, i) => `title.${i}`)]) expect(has(k), k).toBe(true);
  for (const k of [...code.matchAll(/(?<![\w])say\('(\w+)'/g)].map((m) => m[1])) expect(HOST[k], k).toBeTruthy();
});
it('no long dashes, no Latin quotes, no empty text', () => {
  for (const s of every) { expect(s.trim(), s).not.toBe(''); expect(s).not.toMatch(/[–—"]/); }
});
it('the host line for a combo fills its number', () => expect(hostLine('combo', 'm', 0, { n: 4 })).toContain('4'));
it('interface words live in texts.js alone', () => {
  const noComments = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const stray = noComments.split('\n').filter((l) => /[א-ת]{2,}/.test(l) && !/FINALS|replace\(/.test(l));
  expect(stray).toEqual([]);
});
