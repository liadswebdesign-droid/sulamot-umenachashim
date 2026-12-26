// Every answer is worked out again from the figure alone, by solvers that share no code with the generator. They try whole
// families of rules, so a riddle passes only if everything that fits leads to the same number.
import { beforeEach, describe, expect, it } from 'vitest';
import { generate, LEVELS, NUMBER_CODES } from './index.js';

const N = Number(process.env.SEEDS) || 500; // SEEDS=3000 npm test for a wider sweep
const SEEDS = Array.from({ length: N }, (_, i) => i * 7919 + 13);
const S = JSON.stringify;
const MAX_EXPLAIN = 117; // three lines on a phone of 390 pixels, measured with the app's own font
beforeEach(() => new Promise((done) => { setImmediate(done); })); // the checks are long and synchronous: let vitest breathe between them
const near = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const sum = (l) => l.reduce((a, b) => a + b, 0);
const figures = (x) => String(x).split('').map(Number);

// ---- series: the rivals the brief names ------------------------------------------------------------------------------------
const arithmetic = (t) => (t.length > 1 && t.every((x, i) => x === t[0] + i * (t[1] - t[0])) ? t[0] + t.length * (t[1] - t[0]) : null);
const geometric = (t) => { const q = t[1] / t[0]; return t.length > 2 && t.every((x, i) => Math.abs(x - t[0] * q ** i) < 1e-6) ? t[0] * q ** t.length : null; };
const RIVALS = {
  arithmetic, geometric,
  'constant second difference': (t) => { const d = t.slice(1).map((x, i) => x - t[i]); const next = arithmetic(d); return next === null ? null : t[t.length - 1] + next; },
  'a*x+b': (t) => { if (t[1] === t[0]) return null; const a = (t[2] - t[1]) / (t[1] - t[0]); const b = t[1] - a * t[0]; return t.slice(1).every((x, i) => Math.abs(a * t[i] + b - x) < 1e-6) ? Math.round((a * t[t.length - 1] + b) * 1e6) / 1e6 : null; },
  'sum of the previous two': (t) => (t.slice(2).every((x, i) => x === t[i] + t[i + 1]) ? t[t.length - 1] + t[t.length - 2] : null),
  interleaved: (t) => {
    const [other, mine] = [t.filter((_, i) => (t.length - i) % 2), t.filter((_, i) => (t.length - i) % 2 === 0)];
    const go = (l) => arithmetic(l) ?? geometric(l);
    return go(other) === null ? null : go(mine);
  },
};
// ---- series: a wider search that must find the answer ---------------------------------------------------------------------
const PRIMES = near(2, 60).filter((n) => near(2, n - 1).every((k) => n % k));
const isRun = (d, list) => { const at = list.indexOf(d[0]); return at >= 0 && d.every((x, i) => x === list[at + i]) ? list[at + d.length] : null; };
function searchSeries(t) {
  const last = t[t.length - 1];
  const d = t.slice(1).map((x, i) => x - t[i]);
  const out = Object.entries(RIVALS).map(([name, f]) => [name, f(t)]);
  const step = (name, f) => { if (d.every((_, i) => f(t[i], i, t) === t[i + 1])) out.push([name, f(last, t.length - 1, t)]); };
  for (const sign of [1, -1]) {
    for (const [name, list] of [['squares', near(1, 20).map((n) => n * n)], ['primes', PRIMES]]) { const n = isRun(d.map((x) => sign * x), list); if (n !== null) out.push([name, last + sign * n]); }
  }
  if (d.slice(2).every((x, i) => x === d[i] + d[i + 1])) out.push(['steps add up', last + d[d.length - 1] + d[d.length - 2]]);
  step('digit sum', (x) => x + sum(figures(x)));
  step('digit product', (x) => x + figures(x).reduce((a, b) => a * b));
  step('digit squares', (x) => sum(figures(x).map((k) => k * k)));
  for (let c = -9; c <= 9; c++) {
    for (const m of [1, 2]) step('growing factor', (x, i) => x * (i + m) + c);
    for (const p of [0, 1, 2, 3]) for (const q of [-1, 1, 2, 3]) if (t.slice(2).every((x, i) => x === p * t[i + 1] + q * t[i] + c)) out.push([`${p}·x+${q}·y+${c}`, p * last + q * t[t.length - 2] + c]);
  }
  if (t.slice(3).every((x, i) => x === t[i] + t[i + 1] + t[i + 2])) out.push(['previous three', sum(t.slice(-3))]);
  for (const m of [2, 3]) for (let g = -4; g <= 4; g++) for (let a = -14; a <= 14; a++) step('times, then a step that changes', (x, i) => (i % 2 ? x + a + g * ((i - 1) / 2) : m * x));
  { // every other step is the same, the steps between them change evenly
    const [mine, rest] = [d.filter((_, i) => (d.length - i) % 2 === 0), d.filter((_, i) => (d.length - i) % 2)];
    if (mine.length > 2 && rest.length > 2 && new Set(rest).size === 1 && arithmetic(mine) !== null) out.push(['steps between steps', last + arithmetic(mine)]);
  }
  { // two series woven together, one of them with evenly growing steps
    const [mine, rest] = [t.filter((_, i) => (t.length - i) % 2 === 0), t.filter((_, i) => (t.length - i) % 2)];
    if (mine.length > 3 && (arithmetic(rest) ?? geometric(rest)) !== null) out.push(['woven, one grows', RIVALS['constant second difference'](mine)]);
  }
  // operations that come round: each place in the cycle adds a number or multiplies by one, seen at least twice
  for (const len of [2, 3]) {
    const options = near(0, len - 1).map((k) => {
      const pairs = d.flatMap((_, i) => (i % len === k ? [[t[i], t[i + 1]]] : []));
      if (pairs.length < 2) return [];
      const [[a, b]] = pairs;
      return [(x) => x + b - a, (x) => (x * b) / a].filter((f) => pairs.every(([x, y]) => f(x) === y));
    });
    if (options.every((o) => o.length)) for (const f of options[(t.length - 1) % len]) out.push([`cycle of ${len}`, f(last)]);
  }
  return out.filter(([, x]) => x !== null);
}
// ---- one formula for all rows -------------------------------------------------------------------------------------------------
const three = [];
for (const s of [1, -1]) for (const u of [1, -1]) for (const w of [1, -1]) three.push(([a, b, c]) => s * a + u * b + w * c);
for (const [x, y, z] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) for (const s of [1, -1]) {
  three.push((v) => v[x] * v[y] + s * v[z], (v) => (v[x] + s * v[y]) * v[z], (v) => (s * (v[x] - v[y])) * v[z], (v) => v[z] - v[x] * v[y]);
  three.push((v) => (v[x] * v[y]) / v[z], (v) => (v[x] + v[y]) / v[z], (v) => (s * (v[x] - v[y])) / v[z], (v) => v[x] * v[y] * v[z], (v) => v[x] / v[z] + s * v[y], (v) => v[y] / v[z] + s * v[x]);
}
const two = [([a, b]) => Math.abs(a - b), ([a, b]) => a * a + b, ([a, b]) => a * a - b, ([a, b]) => b * b + a, ([a, b]) => b * b - a];
for (const p of near(-3, 3)) for (const q of near(-3, 3)) if (p || q) two.push(([a, b]) => p * a + q * b);
for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) two.push(([a, b]) => a * b + p * a + q * b);
// every value of the hole for which some formula (plus a constant up to 9, or doubled) holds everywhere; `rows` end in the result
function searchFormula(formulas, rows) {
  const whole = rows.filter((v) => !v.includes('?'));
  const open = rows.filter((v) => v.includes('?'));
  const out = new Set();
  for (const f of formulas) {
    const [first] = whole;
    const result = (v) => v[v.length - 1];
    const forms = [near(-9, 9).filter((c) => f(first) + c === result(first)).map((c) => (v) => f(v) + c), f(first) * 2 === result(first) ? [(v) => 2 * f(v)] : []].flat();
    for (const g of forms) {
      if (!whole.every((v) => g(v) === result(v))) continue;
      for (let x = 1; x <= 400; x++) if (open.every((v) => { const w = v.map((y) => (y === '?' ? x : y)); return g(w) === result(w); })) out.add(x);
    }
  }
  return [...out];
}
// ---- linear clues: exact elimination over fractions kept as whole numbers --------------------------------------------------
function eliminate(rows, unknowns, wanted) { // rows: [coefficients…, value]
  const m = rows.map((r) => r.slice());
  let done = 0;
  for (let c = 0; c < unknowns; c++) {
    const at = m.findIndex((r, i) => i >= done && Math.abs(r[c]) > 1e-9);
    if (at < 0) continue;
    [m[done], m[at]] = [m[at], m[done]];
    m[done] = m[done].map((x) => x / m[done][c]);
    m.forEach((r, i) => { if (i !== done && Math.abs(r[c]) > 1e-9) { const k = r[c]; m[i] = r.map((x, j) => x - k * m[done][j]); } });
    done++;
  }
  if (m.some((r) => r.slice(0, unknowns).every((x) => Math.abs(x) < 1e-9) && Math.abs(r[unknowns]) > 1e-6)) return []; // contradiction
  const row = m.find((r) => Math.abs(r[wanted] - 1) < 1e-9 && r.slice(0, unknowns).every((x, j) => j === wanted || Math.abs(x) < 1e-9));
  return row ? [Math.round(row[unknowns] * 1e6) / 1e6] : [];
}
const unit = (n, ones, value) => [...near(0, n - 1).map((i) => ones[i] || 0), value];
function searchMagic(rows) { // ten unknowns: nine places and the common sum
  const v = rows.flat();
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  return eliminate([...lines.map((l) => unit(10, { [l[0]]: 1, [l[1]]: 1, [l[2]]: 1, 9: -1 }, 0)), ...v.flatMap((x, i) => (typeof x === 'number' ? [unit(10, { [i]: 1 }, x)] : []))], 10, v.indexOf('?'));
}
const bricks = (rows) => rows.slice(0, -1).flatMap((row, i) => row.map((top, j) => [rows[i + 1][j], rows[i + 1][j + 1], top]));
function searchSums(rows) {
  const v = rows.flat();
  const places = rows.map((row, i) => row.map((_, j) => (i * (i + 1)) / 2 + j));
  return eliminate([...bricks(places).map(([a, b, top]) => unit(10, { [a]: 1, [b]: 1, [top]: -1 }, 0)), ...v.flatMap((x, i) => (typeof x === 'number' ? [unit(10, { [i]: 1 }, x)] : []))], 10, v.indexOf('?'));
}
// ---- arrows: every arrow is x → m·x + c with m = 1 or c = 0 ----------------------------------------------------------------
const MOVES = [...near(-40, 40).filter(Boolean).map((c) => [1, c]), ...[2, 3, 4, 5, 1 / 2, 1 / 3, 1 / 4, 1 / 5].map((m) => [m, 0])];
function searchArrows(chains) {
  const kinds = [...new Set(chains.flatMap((c) => c.kinds))].sort();
  const found = new Set();
  const links = chains.flatMap(({ nodes, kinds: k }) => { // known number → next known number, and the arrows between
    const known = nodes.flatMap((x, i) => (typeof x === 'number' ? [i] : []));
    return known.slice(1).map((b, i) => ({ from: nodes[known[i]], to: nodes[b], way: k.slice(known[i], b) }));
  });
  const go = (left, move) => {
    for (const l of links) if (l.way.every((k) => move[k])) { let x = l.from; for (const k of l.way) { x = x * move[k][0] + move[k][1]; if (Math.abs(x - Math.round(x)) > 1e-9) return; } if (Math.abs(x - l.to) > 1e-9) return; }
    if (left.length) { for (const m of MOVES) go(left.slice(1), { ...move, [left[0]]: m }); return; }
    const { nodes, kinds: k } = chains.find((c) => c.nodes.includes('?'));
    const ask = nodes.indexOf('?');
    let at = nodes.findIndex((x) => typeof x === 'number');
    let x = nodes[at];
    while (at < ask) { x = x * move[k[at]][0] + move[k[at]][1]; at++; if (Math.abs(x - Math.round(x)) > 1e-9) return; }
    while (at > ask) { at--; x = (x - move[k[at]][1]) / move[k[at]][0]; if (Math.abs(x - Math.round(x)) > 1e-9) return; }
    if (x > 0.5) found.add(Math.round(x));
  };
  // kinds with a number on both sides of one arrow first
  go(kinds.sort((a, b) => links.some((l) => S(l.way) === S([b])) - links.some((l) => S(l.way) === S([a]))), {});
  return [...found];
}

function solve({ type, figure }) {
  switch (type) {
    case 'gen-series': return [...new Set(searchSeries(figure.cells.slice(0, -1)).map(([, x]) => x))];
    case 'gen-circles': return searchFormula(three, figure.discs);
    case 'gen-grid': return searchFormula(two, figure.rows);
    case 'gen-magic': return searchMagic(figure.rows);
    case 'gen-pyramid': return searchFormula(two, bricks(figure.rows));
    case 'gen-pyramid-sum': return searchSums(figure.rows);
    default: return searchArrows(figure.chains);
  }
}

describe.each(NUMBER_CODES)('%s', (code) => {
  it.each(LEVELS)(`level %i: ${N} seeds`, (level) => {
    const bad = [];
    const check = (item, ok, what) => { if (!ok) bad.push(`${item.id}: ${what}`); };
    const list = SEEDS.map((s) => generate(code, level, s));
    list.forEach((item, n) => {
      const { answer, figure, type } = item;
      check(item, S(generate(code, level, SEEDS[n])) === S(item) && S(JSON.parse(S(item))) === S(item), 'the same plain JSON again');
      check(item, item.id === `g:${code}:${level}:${SEEDS[n]}` && item.kind === 'series' && item.level === level && item.answerType === 'number' && Number.isInteger(answer) && answer > 0, 'contract fields');
      check(item, S(figure).split('"?"').length === 2, 'one question mark');
      const found = solve(item);
      check(item, S(found) === S([answer]), `solver finds ${S(found)}, answer ${answer}, ${S(figure)}`);
      if (code === 'ns') {
        const shown = figure.cells.slice(0, -1);
        check(item, shown.length >= 5, 'enough terms');
        for (const [name, rival] of Object.entries(RIVALS)) { const x = rival(shown); check(item, x === null || x === answer, `${name} says ${x}, answer ${answer}`); }
      }
      check(item, item.hints.length === 2 && item.hints.every((h) => !(h.match(/\d+/g) || []).includes(String(answer))), 'hints keep the answer');
      check(item, item.explain.length <= MAX_EXPLAIN, `the explanation is ${item.explain.length} long`);
      if (['ns', 'ng'].includes(code) && type !== 'gen-magic') check(item, item.prompt.includes('משמאל לימין'), 'the direction is said');
      check(item, /^[^.]+\.$/.test(item.explain) && (item.explain.match(/\d+/g) || []).includes(String(answer)) && !/undefined|null|NaN/.test(item.explain + item.hints), 'one clean sentence with the answer');
    });
    expect(bad.slice(0, 8)).toEqual([]);
    if (N === 500) expect(new Set(list.map((x) => S(x.figure))).size).toBeGreaterThan(level === 3 ? 440 : 380);
  }, N * 120);
});

describe('the solvers see a second answer', () => {
  it('1, 2, 4 with too little shown, and a brick that nothing decides', () => {
    expect(new Set(searchSeries([1, 2, 4]).map(([, x]) => x)).size).toBeGreaterThan(1); // 7 or 8
    expect(searchSums([[null], [null, null], [null, null, null], [1, 2, '?', 4]])).toEqual([]);
    expect(searchArrows([{ kinds: [0], nodes: [7, 14] }, { kinds: [0], nodes: [10, '?'] }]).sort()).toEqual([17, 20]);
  });
});
