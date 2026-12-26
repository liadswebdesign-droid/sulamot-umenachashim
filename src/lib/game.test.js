import { beforeAll, describe, expect, it } from 'vitest';
import * as G from './game.js';
import { KINDS, makeLibrary } from './library.js';
import { clashes } from './pools.js';
import { fresh } from './storage.js';
import { make, realLib } from './testkit.js';
import { seeded } from './util.js';

const small = () => makeLibrary(KINDS.flatMap((k) => [1, 2, 3].flatMap((level) => ['a', 'b'].map((t) => make(k, `${k}-${t}${level}`, { level, trap: 'ב' })))));
const start = (lib, patch = {}) => G.deal({ ...fresh(() => 0.5), ...patch }, lib, seeded(1));
const put = (s, lib, id, extra = {}) => { const x = structuredClone(s); Object.assign(x.round.cur, { id, tries: [], picks: [], hints: 0, done: null, ...extra }); return x; };
const byLevel = (lib, level) => Object.values(lib.byKind).flat().find((x) => x.level === level).id;

describe('answers move the ball', () => {
  const lib = small();
  it('one square and three buttons for a clean solve; one step less with a hint', () => {
    let s = put(start(lib), lib, byLevel(lib, 1));
    let r = G.answer(s, lib, 0);
    expect(r).toMatchObject({ result: 'right', event: { from: 1, to: 2, ladder: false, clean: true, combo: 1 } });
    expect(r.state.marbles).toHaveLength(3);
    expect(r.state.solved).toBe(1);
    r = G.answer(G.hint(s, lib), lib, 0);
    expect(r.state.marbles).toHaveLength(2);
  });
  it('a hard one at the first try climbs a ladder, a second try does not', () => {
    const s = put(start(lib), lib, byLevel(lib, 3));
    expect(G.answer(s, lib, 0).event).toMatchObject({ ladder: true, to: 4 });
    const missed = G.answer(s, lib, 2);
    expect(missed.result).toBe('wrong');
    expect(G.answer(missed.state, lib, 0).event).toMatchObject({ ladder: false, to: 2 });
  });
  it('the trap answer slides back two squares, once per riddle, and leaves the riddle open', () => {
    const s = put({ ...start(lib), board: { n: 0, pos: 6, golden: 10, gold: 'hidden' } }, lib, byLevel(lib, 1));
    const r = G.answer(s, lib, 1);
    expect(r).toMatchObject({ result: 'trap', event: { from: 6, to: 4 } });
    expect(r.state.round.cur.done).toBe(null);
    const again = G.answer(r.state, lib, 1);
    expect(again).toMatchObject({ result: 'empty' });
    expect(again.state.board.pos).toBe(4);
  });
  it('a miss halves the row in hand, once per riddle, and never takes buttons', () => {
    let s = put({ ...start(lib), combo: 6, marbles: 'www' }, lib, byLevel(lib, 1));
    s = G.answer(s, lib, 2).state;
    expect(s.combo).toBe(3);
    s = G.answer(s, lib, 1).state;
    expect([s.combo, s.marbles]).toEqual([3, 'www']);
  });
  it('the same typed miss twice counts once', () => {
    const l = makeLibrary([make('series', 'n', { answerType: 'number', answer: 5, options: undefined })]);
    let r = G.answer(start(l), l, '4');
    r = G.answer(r.state, l, '4');
    expect(r.result).toBe('wrong');
    expect(active(r.state).cur.tries).toEqual(['wrong']);
  });
  it('a finished board hatches and the next one opens', () => {
    const s = put({ ...start(lib), board: { n: 0, pos: 19, golden: 10, gold: 'done' } }, lib, byLevel(lib, 1));
    const r = G.answer(s, lib, 0, () => 0);
    expect(r.event).toMatchObject({ hatch: true, to: 20, board: 0 });
    expect(r.state.board).toMatchObject({ n: 1, pos: 1, gold: 'hidden' });
  });
  it('the golden square makes the next riddle golden: hard, a ladder and twice the buttons', () => {
    let s = put({ ...start(lib), board: { n: 0, pos: 9, golden: 10, gold: 'hidden' } }, lib, byLevel(lib, 1));
    const r = G.answer(s, lib, 0);
    expect(r.event.gold).toBe(true);
    s = G.deal(G.finish(r.state), lib, seeded(3));
    expect(s.round.cur.golden).toBe(true);
    expect(lib.get(s.round.cur.id).level).toBe(3);
    const g = G.answer(s, lib, 0);
    expect(g.event).toMatchObject({ golden: true, ladder: true, marbles: 'gggggg' });
    expect(g.state.board.gold).toBe('done');
  });
  it('a solved riddle takes no second answer', () => {
    const r = G.answer(put(start(lib), lib, byLevel(lib, 1)), lib, 0);
    expect(G.answer(r.state, lib, 0)).toMatchObject({ result: 'empty', state: { solved: 1 } });
  });
});
const { active } = G;

describe('"show me"', () => {
  it('is always allowed and the riddle returns later in a round', () => {
    const lib = small();
    let s = start(lib);
    const id = s.round.cur.id;
    s = G.reveal(s);
    expect(s.missed).toMatchObject([{ id }]);
    let back = 0;
    for (let i = 0; i < 24 && !back; i++) {
      s = G.deal(G.finish(s), lib, seeded(i));
      if (s.round.cur?.id === id) back = i + 1;
      else if (s.round.cur) s = G.answer(s, lib, 0).state;
    }
    expect(back).toBeGreaterThanOrEqual(7);
    s = G.answer(s, lib, 0).state;
    expect(s.missed).toEqual([]);
  });
  it('a review visit goes through the missed ones and the round waits', () => {
    const lib = small();
    const ids = lib.byKind.words.slice(0, 3).map((x) => x.id);
    const s0 = { ...start(lib), missed: ids.map((id) => ({ id, due: 999 })) };
    let s = G.deal(G.startReview(s0, lib), lib);
    for (let i = 0; i < 3; i++) { expect(ids).toContain(active(s).cur.id); s = G.finish(G.answer(s, lib, 0).state); if (i < 2) s = G.deal(s, lib); }
    expect(s.side.over).toBe(true);
    expect(s.missed).toEqual([]);
    expect(G.settle(s).round.cur.id).toBe(s0.round.cur.id);
  });
});

describe('the real riddles', () => {
  let lib;
  beforeAll(async () => { lib = await realLib(); });
  // plays n riddles and returns the rounds as lists of items
  function playOn(n, seed) {
    const rnd = seeded(seed);
    let s = { ...fresh(rnd), host: 'm' };
    const rounds = [[]];
    for (let i = 0; i < n; i++) {
      s = G.deal(s, lib, rnd);
      const item = lib.get(s.round.cur.id);
      if (s.round.i === 0 && i) rounds.push([]);
      rounds.at(-1).push(item);
      const r = G.answer(s, lib, item.answerType === 'choice' ? item.answer : String(item.answer), rnd);
      expect(r.result, item.id).toBe('right');
      s = G.finish(r.state, rnd);
    }
    return rounds;
  }
  it('no riddle returns before the written ones are used up; generated ones never return', () => {
    const all = playOn(500, 11).flat();
    const count = new Map();
    for (const x of all) count.set(x.id, (count.get(x.id) || 0) + 1);
    const twice = [...count].filter(([, c]) => c > 1).map(([id]) => id);
    for (const id of twice) {
      expect(id.startsWith('g:')).toBe(false);
      const kind = lib.get(id).kind;
      const second = all.findLastIndex((x) => x.id === id);
      const before = new Set(all.slice(0, second).map((x) => x.id));
      expect(lib.byKind[kind].every((x) => before.has(x.id)), `${id} came back early`).toBe(true);
    }
  }, 30000);
  it('mixed rounds: neighbours of different types, nothing alike and no shared idea in one round', () => {
    for (const seed of [1, 2, 3]) {
      const rounds = playOn(150, seed);
      const flat = rounds.flat();
      for (let i = 1; i < flat.length; i++) expect(flat[i].type, `${flat[i - 1].id} ${flat[i].id}`).not.toBe(flat[i - 1].type);
      let near = 0;
      rounds.forEach((r, n) => {
        expect(r).toHaveLength(G.ROUND);
        expect(new Set(r.map((x) => x.kind)).size).toBeGreaterThanOrEqual(4);
        r.forEach((x, i) => expect(clashes(x, r.slice(0, i)), r.map((y) => y.id).join()).toBe(false));
        const ideas = r.map((x) => x.idea).filter(Boolean);
        expect(new Set(ideas).size).toBe(ideas.length);
        if (n) near += rounds[n - 1].filter((x) => x.idea && ideas.includes(x.idea)).length;
      });
      expect(near).toBe(0);
    }
  }, 30000);
  it('levels rise inside a round and the very first riddle needs only a tap', () => {
    const [first] = playOn(5, 4);
    expect(first[0]).toMatchObject({ level: 1, answerType: 'choice' });
    expect(first.map((x) => x.level)).toEqual([1, 1, 1, 2, 2]);
  });
  it('when the written riddles of a kind run out, generated ones go on', () => {
    const seen = Object.fromEntries(lib.byKind.series.map((x, i) => [x.id, i + 1]));
    const s = { ...fresh(seeded(1)), serial: 500, rounds: 3, seen };
    s.round = { ...G.deal(s, lib, seeded(1)).round, cur: null, ids: [], kinds: ['series'] };
    expect(G.deal(s, lib, seeded(2)).round.cur.id).toMatch(/^g:/);
  });
});
