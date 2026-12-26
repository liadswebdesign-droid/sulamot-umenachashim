// The solvers below share no code with the generator: they read only the visible cells, put every possible value into the
// gap and keep the values that make the whole figure regular. Exactly one option may survive.
import { beforeEach, describe, expect, it } from 'vitest';
import { pictureDiff } from './draw.js';
import { figureLabel } from './labels.js';
import { generate, LEVELS, SHAPE_CODES } from './index.js';

const N = Number(process.env.SEEDS) || 500; // SEEDS=3000 npm test for a wider sweep
const SEEDS = Array.from({ length: N }, (_, i) => i * 7919 + 13);
const items = {};
const all = (code, level) => (items[code + level] ??= SEEDS.map((s) => generate(code, level, s)));
const S = JSON.stringify;
const MAX_EXPLAIN = 112; // three lines on a phone of 390 pixels, measured with the app's own font
beforeEach(() => new Promise((done) => { setImmediate(done); })); // the checks are long and synchronous: let vitest breathe between them
const wrap = (x, m) => ((x % m) + m) % m;
const turns = (step, n) => Array.from({ length: n }, (_, i) => i * step);
const DOMAIN = { r: turns(45, 8), or: turns(45, 8), ir: turns(45, 8), p: turns(1, 8), q: turns(1, 8), n: [1, 2, 3, 4, 5, 6, 7, 8], b: [1, 2, 3, 4, 5] };
const ROUND = { r: 360, or: 360, ir: 360, p: 8, q: 8 };

// ---- is a full 3x3 grid of values regular? -------------------------------------------------------------------------
function regularGrid(key, g) {
  const rows = [0, 1, 2].map((i) => g.slice(3 * i, 3 * i + 3));
  const cols = [0, 1, 2].map((j) => rows.map((row) => row[j]));
  const flat = (l) => l[0] === l[1] && l[1] === l[2];
  const mixed = (l) => new Set(l).size === 3;
  if (rows.every(flat) || cols.every(flat)) return true;
  if (new Set(g).size === 3 && rows.every(mixed) && cols.every(mixed)) return true;
  if (typeof g[0] !== 'number') return false;
  const gap = (a, b) => (ROUND[key] ? wrap(b - a, ROUND[key]) : b - a);
  for (const lines of [rows, cols]) {
    // equal steps along every line; one line that steps differently from two that agree is a mistake and not a rule
    const steps = new Set(lines.map((l) => gap(l[0], l[1])));
    if (steps.size !== 2 && lines.every((l) => gap(l[0], l[1]) === gap(l[1], l[2]))) return true;
    if (!ROUND[key] && (lines.every((l) => l[0] + l[1] === l[2]) || lines.every((l) => l[1] + l[2] === l[0]))) return true;
  }
  return false;
}
// ---- is a full row of six values regular? -----------------------------------------------------------------------------
function regularRow(key, v) {
  for (const p of [1, 2, 3]) if (v.every((x, i) => i < p || v[i - p] === x)) return true;
  if (typeof v[0] !== 'number') return false;
  const m = ROUND[key] || 1e9;
  const step = v.slice(1).map((x, i) => wrap(x - v[i], m));
  if (step.every((d, i) => i < 2 || d === step[i - 2])) return true;
  const bend = step.slice(1).map((x, i) => wrap(x - step[i], m));
  return bend.every((x) => x === bend[0]);
}
// options (indexes) and domain values that fit, one feature at a time
function solveFeatures(item, features, regular) {
  const { cells } = item.figure;
  const at = cells.indexOf('?');
  const fill = (key, x) => cells.map((c, i) => (i === at ? x : c[key]));
  const seen = cells.filter((c) => c !== '?');
  const lone = features.filter((key) => (DOMAIN[key] || [...new Set(seen.map((c) => c[key]))]).filter((x) => regular(key, fill(key, x))).length !== 1);
  return { lone, fits: item.options.map((o) => o.tile).flatMap((t, i) => (features.every((key) => regular(key, fill(key, t[key]))) ? [i] : [])) };
}
const PARTS = { on: 9, in: 4 };
// ---- overlays: learn what happens to a part that is (or is not) in the two other drawings ----------------------------
function solveOverlay(item) {
  const { cells } = item.figure;
  const gap = cells.indexOf('?');
  const [row, col] = [Math.floor(gap / 3), gap % 3];
  const guesses = (key) => {
    const out = [];
    for (const down of [false, true]) {
      const cell = (line, k) => cells[down ? 3 * k + line : 3 * line + k];
      const [mine, target] = down ? [col, row] : [row, col];
      const from = [0, 1, 2].filter((k) => k !== target);
      const table = {};
      let sound = true;
      for (const line of [0, 1, 2].filter((l) => l !== mine)) for (let q = 0; q < PARTS[key]; q++) {
        const [a, b, c] = [...from, target].map((k) => cell(line, k)[key].includes(q));
        if (table[[a, b]] !== undefined && table[[a, b]] !== c) sound = false;
        table[[a, b]] = c;
      }
      const need = Array.from({ length: PARTS[key] }, (_, q) => table[from.map((k) => cell(mine, k)[key].includes(q))]);
      if (sound) out.push(need.includes(undefined) ? null : need.flatMap((v, q) => (v ? [q] : [])));
    }
    return out;
  };
  const parts = ['on', 'in'].filter((k) => k in item.options[0].tile);
  const known = parts.map(guesses);
  const rest = ['s', 'f'].filter((k) => k in item.options[0].tile);
  const other = solveFeatures(item, rest, regularGrid);
  return {
    lone: [...other.lone, ...parts.filter((_, i) => new Set(known[i].map(S)).size !== 1 || known[i][0] === null)],
    fits: other.fits.filter((i) => parts.every((k, n) => S(item.options[i].tile[k]) === S(known[n][0]))),
  };
}
// ---- carpets: every way in which the visible part repeats or mirrors itself --------------------------------------------
const CORNERS = { h: [1, 0, 3, 2], v: [3, 2, 1, 0], hv: [2, 3, 0, 1] };
function solveCarpet(item) {
  const { cells, w, h } = item.figure;
  const holes = cells.flatMap((c, i) => (c === '?' ? [i] : []));
  const seen = cells.flatMap((c, i) => (c === '?' ? [] : [i]));
  const guesses = [];
  const keys = Object.keys(item.options[0].cells[0]);
  // repeats: the value depends only on (a·x + b·y) mod p
  const byKey = keys.map((key) => {
    const found = new Set();
    for (let p = 1; p <= 4; p++) for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) {
      const lane = (i) => (a * (i % w) + b * Math.floor(i / w)) % p;
      const value = {};
      if (seen.every((i) => { const l = lane(i); if (!(l in value)) value[l] = cells[i][key]; return value[l] === cells[i][key]; }) && holes.every((i) => lane(i) in value)) found.add(S(holes.map((i) => value[lane(i)])));
    }
    return [...found].map((x) => JSON.parse(x));
  });
  if (byKey.every((f) => f.length)) {
    for (const f of byKey) if (f.length > 1) return { lone: ['repeat'], fits: [] };
    guesses.push(holes.map((_, n) => Object.fromEntries(keys.map((key, k) => [key, byKey[k][0][n]]))));
  }
  // mirrors and half turns, with or without swapping full and striped
  if (keys.includes('r')) for (const [way, corner] of Object.entries(CORNERS)) for (const swap of [false, true]) {
    const twin = (i) => { const [x, y] = [i % w, Math.floor(i / w)]; return (way.includes('v') ? h - 1 - y : y) * w + (way.includes('h') ? w - 1 - x : x); };
    const image = (c) => ({ ...c, r: corner[c.r], f: swap ? { solid: 'stripes', stripes: 'solid', white: 'white' }[c.f] : c.f });
    const same = (a, b) => a.r === b.r && a.f === b.f;
    if (seen.every((i) => cells[twin(i)] === '?' || same(cells[i], image(cells[twin(i)]))) && holes.every((i) => cells[twin(i)] !== '?')) guesses.push(holes.map((i) => image(cells[twin(i)])));
  }
  const one = new Set(guesses.map((g) => S(g.map((c) => keys.map((k) => c[k]))))).size === 1;
  return { lone: one ? [] : ['carpet'], fits: item.options.flatMap((o, i) => (guesses.length && o.cells.every((c, n) => keys.every((k) => c[k] === guesses[0][n][k])) ? [i] : [])) };
}
function solve(item) {
  if (item.figure.k === 'carpet') return solveCarpet(item);
  const features = Object.keys(item.options[0].tile).filter((k) => !['k', 'v'].includes(k));
  if (features.includes('on')) return solveOverlay(item);
  return solveFeatures(item, features, item.figure.k === 'strip' ? regularRow : regularGrid);
}

describe.each(SHAPE_CODES)('%s', (code) => {
  it.each(LEVELS)(`level %i: ${N} seeds`, (level) => {
    const list = all(code, level);
    const bad = [];
    const check = (item, ok, what) => { if (!ok) bad.push(`${item.id}: ${what}`); };
    list.forEach((item, n) => {
      const right = item.options[item.answer];
      check(item, S(generate(code, level, SEEDS[n])) === S(item) && S(JSON.parse(S(item))) === S(item), 'the same plain JSON again');
      check(item, item.id === `g:${code}:${level}:${SEEDS[n]}` && item.kind === 'shapes' && item.level === level && item.answerType === 'choice' && item.options.length === 4 && right, 'contract fields');
      const { fits, lone } = solve(item);
      check(item, S(fits) === S([item.answer]), `solver finds ${S(fits)}, answer ${item.answer}`);
      check(item, !lone.length, `more or less than one value fits: ${lone}`);
      for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) {
        const [a, b] = [item.options[i], item.options[j]];
        check(item, pictureDiff(a.tile || a, b.tile || b) >= 0.02, 'two options look alike');
        check(item, figureLabel(a) !== figureLabel(b), 'two options sound alike');
      }
      if (right.tile) for (const o of item.options) if (o !== right) {
        check(item, [1, 2].includes(Object.keys(right.tile).filter((k) => S(o.tile[k]) !== S(right.tile[k])).length), 'a wrong option breaks one rule or two');
      }
      check(item, item.hints.length === 2 && item.hints.every((h) => !h.includes(figureLabel(right)) && !/אפשרות|תשוב/.test(h)), 'hints keep the answer');
      check(item, item.optionLayout === (code === 'cp' ? '2x2' : undefined), 'large options for carpets only');
      check(item, item.explain.length <= MAX_EXPLAIN, `the explanation is ${item.explain.length} long`);
      check(item, /^[^.]+\.$/.test(item.explain) && !/undefined|null|NaN/.test(item.explain + item.hints), 'one clean sentence');
    });
    expect(bad.slice(0, 8)).toEqual([]);
    for (const p of [0, 1, 2, 3]) { const share = list.filter((x) => x.answer === p).length / N; expect(share).toBeGreaterThan(0.17); expect(share).toBeLessThan(0.33); }
    if (N === 500) expect(new Set(list.map((x) => S(x.figure))).size).toBeGreaterThan(450);
  }, N * 120);
});

// ---- guessing from the four options alone, without looking at the riddle ---------------------------------------------------
// what an option shows, one value per feature: parts of a drawing and cells of a carpet count one by one
const traits = (o) => (o.cells ? o.cells.flatMap((c) => Object.values(c)) : Object.entries(o.tile).flatMap(([k, v]) => (PARTS[k] ? Array.from({ length: PARTS[k] }, (_, q) => v.includes(q)) : [v])));
const rules = (o) => (o.cells ? Object.keys(o.cells[0]).map((k) => S(o.cells.map((c) => c[k]))) : Object.values(o.tile).map(S));
const alike = (list) => (a) => sum(list, (b) => a.filter((v, i) => v === b[i]).length);
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
const scoreBy = {
  'most like the other three (picture)': (options) => options.map((a) => -sum(options, (b) => pictureDiff(a.tile || a, b.tile || b))),
  'most like the other three (features)': (options) => { const l = options.map(rules); return l.map(alike(l)); },
  'majority per feature': (options) => {
    const l = options.map(traits);
    const most = l[0].map((_, i) => { const votes = l.map((x) => l.filter((y) => y[i] === x[i]).length); return votes.filter((v) => v === Math.max(...votes)).length === Math.max(...votes) ? l[votes.indexOf(Math.max(...votes))][i] : undefined; });
    return l.map((x) => x.filter((v, i) => most[i] !== undefined && v === most[i]).length);
  },
};
scoreBy['least like the other three (picture)'] = (options) => scoreBy['most like the other three (picture)'](options).map((x) => -x);
// how often a strategy is right; a tie between k options is right once in k
function luck(list, score) {
  return sum(list, ({ options, answer }) => { const v = score(options).map((x) => Math.round(x * 1e6)); const top = Math.max(...v); return v[answer] === top ? 1 / v.filter((x) => x === top).length : 0; }) / list.length;
}
describe('guessing without solving', () => {
  it.each(SHAPE_CODES)('%s: no strategy does much better (or worse) than chance', (code) => {
    const table = Object.entries(scoreBy).flatMap(([name, score]) => LEVELS.map((level) => [`${name}, level ${level}`, luck(all(code, level), score)]));
    if (process.env.SCORES) console.log(code, table.map(([n, x]) => `${n}: ${(100 * x).toFixed(1)}%`).join('\n   '));
    expect(table.filter(([, x]) => x > 0.35 || x < 0.15)).toEqual([]);
  }, N * 120);
  it('the check catches options that each break one rule', () => {
    const t = (o, s, f) => ({ tile: { k: 'badge', o, s, f } });
    const options = [t('circle', 'star', 'solid'), t('square', 'star', 'solid'), t('circle', 'heart', 'solid'), t('circle', 'star', 'white')];
    for (const name of Object.keys(scoreBy).slice(1, 3)) expect(luck([{ options, answer: 0 }], scoreBy[name])).toBe(1);
  });
});

describe('the solvers notice a mistake', () => {
  it('another option in the gap, or a cell changed, is not accepted', () => {
    const [item] = all('mx', 3);
    const wrong = item.options[(item.answer + 1) % 4].tile;
    const cells = item.figure.cells.map((c) => (c === '?' ? wrong : c));
    expect(Object.keys(wrong).filter((k) => k !== 'k').every((k) => regularGrid(k, cells.map((c) => c[k])))).toBe(false);
    expect(regularRow('p', [0, 1, 3, 6, 2, 7])).toBe(true); // growing steps
    expect(regularRow('p', [0, 1, 3, 6, 2, 6])).toBe(false);
  });
});
