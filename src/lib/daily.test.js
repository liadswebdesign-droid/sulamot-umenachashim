import { beforeAll, expect, it } from 'vitest';
import { dailyId, dateKey, dayNumber } from './daily.js';
import { shareText } from './share.js';
import { realLib } from './testkit.js';

let lib;
beforeAll(async () => { lib = await realLib(); });
const day = (i) => dateKey(new Date(2026, 11, 25 + i));

it('follows the local calendar date', () => {
  expect(dateKey(new Date(2027, 0, 3, 0, 0, 1))).toBe('2027-01-03');
  expect(dateKey(new Date(2027, 0, 3, 23, 59, 59))).toBe('2027-01-03');
  expect(dayNumber('2026-12-25')).toBe(1);
  expect(dayNumber('2027-03-27') - dayNumber('2027-03-26')).toBe(1); // the clock changes that night in Israel
});
it('is the same for everyone, changes daily and does not return within a hundred days', () => {
  const ids = Array.from({ length: 100 }, (_, i) => dailyId(lib.byKind, day(i)));
  expect(ids.every((id) => lib.get(id))).toBe(true);
  expect(new Set(ids).size).toBe(100);
  const other = { ...lib.byKind, words: [...lib.byKind.words].reverse() }; // the order of the files does not matter
  expect(dailyId(other, day(4))).toBe(ids[4]);
  expect(dailyId({}, day(0))).toBe(null);
});
it('the share text tells how it went, and neither riddle nor answer nor player', () => {
  const URL_ = 'https://example.test/game/';
  for (let i = 0; i < 60; i++) {
    const id = dailyId(lib.byKind, day(i));
    const x = lib.get(id);
    for (const rec of [{ id, tries: ['right'], hints: 0, solved: true }, { id, tries: ['wrong', 'trap', 'right'], hints: 2, solved: true }, { id, tries: ['wrong'], hints: 0, solved: false }]) {
      const s = shareText(rec, day(i), URL_);
      expect(s).not.toContain(id);
      expect(s).not.toContain(x.prompt);
      const [, trail] = s.split('\n');
      expect(trail).toMatch(/^(🟧|🐍|🟩|👀)+( 💡×\d)?$/u);
      expect(s.endsWith(URL_)).toBe(true);
    }
  }
  // the text depends on the date, the tries and the hints alone, so no answer can slip into it
  expect(shareText({ id: 'a', tries: ['right'], hints: 1, solved: true }, day(0), URL_)).toBe(shareText({ id: 'b', tries: ['right'], hints: 1, solved: true, answer: 'סוד' }, day(0), URL_));
});
