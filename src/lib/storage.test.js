import { afterEach, expect, it, vi } from 'vitest';
import { fresh, KEY, load, migrate, save, VERSION } from './storage.js';

afterEach(() => vi.unstubAllGlobals());

it('keeps to its own keys', () => {
  expect(KEY.startsWith('rd:')).toBe(true);
});
it('keeps a good state exactly', () => {
  const s = { ...fresh(() => 0.3), host: 'f', serial: 9, seen: { 'w-001': 3 }, marbles: 'wsg', solved: 4, before: ['w-001'], lastType: 'pun', lastParty: 'flip', missed: [{ id: 'w-002', due: 12 }],
    round: { mode: 'round', i: 1, total: 5, queue: [], kinds: ['words'], ids: ['w-001'], pips: ['solved'], cur: { id: 'w-003', tries: ['wrong'], picks: ['x'], hints: 1, golden: false, done: null, draft: 'חצי' }, over: false },
    scene: { kind: 'shown', event: null, board: { n: 0, pos: 2, golden: 9, gold: 'hidden' } }, daily: { '2026-12-25': { id: 'w-001', tries: ['right'], hints: 0, solved: true } } };
  expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
});
it('anything else becomes a state the app can run on, field by field', () => {
  for (const bad of [null, undefined, 3, 'x', [], true]) expect(migrate(bad, () => 0)).toEqual(fresh(() => 0));
  const s = migrate({ host: 'z', solved: 12, serial: -1, combo: 1.5, round: { mode: 'round' }, side: 7, scene: { kind: 'solve' }, board: { n: 0, pos: 99, golden: 9, gold: 'hidden' }, marbles: 'wxq<s', missed: [{ id: 4 }, { id: 'a', due: 1 }], before: ['a', 5], daily: { nope: {}, '2026-12-25': { tries: [], solved: true } } }, () => 0);
  expect(s).toMatchObject({ v: VERSION, host: null, solved: 12, serial: 0, combo: 0, round: null, side: null, scene: null, marbles: 'ws', missed: [{ id: 'a', due: 1 }], before: ['a'] });
  expect(s.board.pos).toBe(1);
  expect(Object.keys(s.daily)).toEqual(['2026-12-25']);
});
it('blocked or broken storage never stops the game', () => {
  vi.stubGlobal('localStorage', { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } });
  expect(load().host).toBe(null);
  expect(() => save(fresh())).not.toThrow();
  vi.stubGlobal('localStorage', { getItem: () => '{broken' });
  expect(load().v).toBe(VERSION);
});
