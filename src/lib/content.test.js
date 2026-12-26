// Every riddle against the code that plays it.
import { beforeAll, describe, expect, it } from 'vitest';
import { answerShown, check, trapIndex } from './answers.js';
import { PARTIES, partyPower, pickParty } from './party.js';
import { layoutOf, rich } from './rich.js';
import { realLib, WRITTEN } from './testkit.js';
import { seeded } from './util.js';

let lib;
beforeAll(async () => { lib = await realLib(); });

describe('written riddles', () => {
  it('are all playable', () => {
    expect(WRITTEN.length).toBeGreaterThanOrEqual(500);
    expect(WRITTEN.filter((x) => !lib.get(x.id)).map((x) => x.id)).toEqual([]);
  });
  it('accept their own answer in every accepted spelling, and catch their own trap', () => {
    for (const x of WRITTEN) {
      expect(check(x, x.answerType === 'choice' ? x.answer : String(x.answer)), x.id).toBe('right');
      for (const a of x.accept || []) expect(check(x, a), `${x.id} ${a}`).toBe('right');
      if (x.trap === undefined || x.trap === null) continue;
      expect(check(x, x.answerType === 'choice' ? trapIndex(x) : String(x.trap)), `${x.id} trap`).toBe('trap');
      expect(x.trapReply, x.id).toBeTruthy();
    }
  });
  it('fit the keypad and the text field', () => {
    for (const x of WRITTEN) {
      if (x.answerType === 'number') expect(String(x.answer), x.id).toMatch(/^\d{1,12}(\.\d+)?$/);
      if (x.answerType === 'text') expect(String(x.answer).length, x.id).toBeLessThan(40);
    }
  });
  it('lose no character on the way to the screen, brackets become highlights', () => {
    for (const x of WRITTEN) for (const s of [x.prompt, x.explain, ...x.hints, ...(x.lines || []), ...(x.options || [])]) {
      const parts = rich(s);
      const back = parts.map((p) => (p.t === 'blank' ? '_' : p.s)).join('').replace(/[״׳"'_]/g, '');
      expect(back, x.id).toBe(String(s).replace(/[[\]]/g, '').replace(/[״׳"'_]/g, ''));
      expect(parts.some((p) => p.t !== 'blank' && /[[\]]/.test(p.s)), x.id).toBe(false);
    }
  });
  it('get a layout for their lines', () => {
    const used = new Set(WRITTEN.map(layoutOf).filter(Boolean));
    for (const l of ['grid', 'chips', 'sums', 'rungs', 'talk', 'list']) expect(used.has(l), l).toBe(true);
    for (const x of WRITTEN) if (x.lines?.length) expect(layoutOf(x), x.id).toBeTruthy();
  });
});
it('generated riddles of every code and level are playable and answerable', () => {
  for (const code of Object.values(lib.codes).flat()) for (const level of [1, 2, 3]) for (const seed of [1, 77, 1234]) {
    const x = lib.get(`g:${code}:${level}:${seed}`);
    expect(x, `${code} ${level} ${seed}`).toBeTruthy();
    expect(x.level).toBe(level);
    expect(check(x, x.answerType === 'choice' ? x.answer : String(x.answer))).toBe('right');
    expect(answerShown(x)).toBeDefined();
  }
});
it('there are at least six celebrations, never the same twice in a row, and hard ones are bigger', () => {
  expect(PARTIES.length).toBeGreaterThanOrEqual(6);
  const rnd = seeded(5);
  const seen = new Set();
  let last = null;
  for (let i = 0; i < 300; i++) { const p = pickParty(last, rnd); expect(p).not.toBe(last); last = p; seen.add(p); }
  expect(seen.size).toBe(PARTIES.length);
  expect(partyPower({ level: 1, combo: 1, clean: false })).toBeLessThan(partyPower({ level: 3, combo: 3, clean: true }));
});
