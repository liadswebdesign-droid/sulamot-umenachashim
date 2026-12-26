// The riddle of the day: a function of the local calendar date and the written riddles only, so everybody gets the same one.
import { hash } from './util.js';

const FIRST_DAY = '2026-12-25'; // riddle number 1
const KINDS = ['words', 'traps', 'logic', 'series'];

export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayOf = (key) => Math.round(Date.parse(`${key}T00:00:00Z`) / 86400000);
export const dayNumber = (key) => dayOf(key) - dayOf(FIRST_DAY) + 1;
const mod = (a, n) => ((a % n) + n) % n;

// Kinds take turns; inside a kind a fixed shuffled order is walked to its end before anything returns.
export function dailyId(byKind, key) {
  const kinds = KINDS.filter((k) => byKind[k]?.length);
  if (!kinds.length) return null;
  const n = dayNumber(key) - 1;
  const kind = kinds[mod(n, kinds.length)];
  const fair = byKind[kind].filter((x) => x.level === 2);
  const ids = (fair.length ? fair : byKind[kind]).map((x) => x.id).sort((a, b) => hash(`day:${a}`) - hash(`day:${b}`) || (a < b ? -1 : 1));
  return ids[mod(Math.floor(n / kinds.length), ids.length)];
}
