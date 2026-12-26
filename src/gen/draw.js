// From plain shape tokens to drawing primitives, and from primitives to a small raster. Figure.jsx paints the same
// primitives that raster() samples, so "do these two options look the same?" is answered from the picture.
//
// Tiles (a 100x100 box; r = clockwise degrees from "up"; places run clockwise from the top left corner):
//   { k:'badge', o, s, f, r? }           a big outline with one shape inside
//   { k:'count', s, n, f }               n small shapes
//   { k:'card',  s, r, f, b? }           one pointing shape, with b dots under it
//   { k:'nest',  v, or, s, ir, f }       a frame turned by `or` round a pointing shape turned by `ir`
//   { k:'orbit', p, q?, s, f }           a ball (p) and a diamond (q) at eight places round a shape
//   { k:'segs',  v:'lines'|'dots'|'petal', on:[…], in?:[…], s?, f? }   overlay drawings; `in` = quarters of the centre
// Carpet cells: { m:'tri'|'fan', r:0..3, f }  one corner of the cell filled (0 = top left, clockwise)
//               { m:'shape', s, f, ring }     a small shape, with or without a ring
// Fills: white | solid | stripes.
import { mod, range } from './rng.js';

const RAD = Math.PI / 180;
const r1 = (v) => Math.round(v * 10) / 10 || 0; // rounded, so every engine samples the same picture
const arc = (cx, cy, R, from, to, n) => range(n + 1).map((i) => {
  const a = (from + ((to - from) * i) / n) * RAD;
  return [cx + R * Math.sin(a), cy - R * Math.cos(a)];
});

// closed outlines in a unit box, pointing up
const OUTLINE = {
  square: [[-0.84, -0.84], [0.84, -0.84], [0.84, 0.84], [-0.84, 0.84]],
  triangle: [[0, -0.98], [1, 0.76], [-1, 0.76]],
  diamond: [[0, -1.08], [1.08, 0], [0, 1.08], [-1.08, 0]],
  hexagon: arc(0, 0, 1.02, 30, 330, 5),
  cross: [[-0.34, -0.95], [0.34, -0.95], [0.34, -0.34], [0.95, -0.34], [0.95, 0.34], [0.34, 0.34], [0.34, 0.95], [-0.34, 0.95], [-0.34, 0.34], [-0.95, 0.34], [-0.95, -0.34], [-0.34, -0.34]],
  star: range(10).map((i) => { const R = i % 2 ? 0.5 : 1.08; return [R * Math.sin(36 * i * RAD), 0.06 - R * Math.cos(36 * i * RAD)]; }),
  heart: range(30).map((i) => {
    const a = i * 12 * RAD;
    return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.5 - 0.08];
  }),
  arrow: [[0, -1], [0.86, -0.1], [0.36, -0.1], [0.36, 1], [-0.36, 1], [-0.36, -0.1], [-0.86, -0.1]],
  house: [[0, -1], [0.86, -0.22], [0.62, -0.22], [0.62, 0.9], [-0.62, 0.9], [-0.62, -0.22], [-0.86, -0.22]],
  comb: [[-0.9, -0.8], [-0.52, -0.8], [-0.52, 0.05], [-0.19, 0.05], [-0.19, -0.8], [0.19, -0.8], [0.19, 0.05], [0.52, 0.05], [0.52, -0.8], [0.9, -0.8], [0.9, 0.75], [-0.9, 0.75]],
  moon: [...arc(0, -0.05, 0.98, 57, 303, 20), ...arc(0, -0.52, 0.83, 267, 93, 14)],
};

// One shape. Primitives: polygon { t:'p', d, f, w } · circle { t:'c', x, y, r, f, w } · line { t:'l', d, w }; h = stripe step.
function shape(s, { f = 'white', r = 0, x = 50, y = 50, k = 36, w = 4, h = 9 }) {
  const [cos, sin] = [Math.cos(r * RAD), Math.sin(r * RAD)];
  const at = ([a, b]) => [r1(x + k * (a * cos - b * sin)), r1(y + k * (a * sin + b * cos))];
  if (s === 'circle') return [{ t: 'c', x, y, r: r1(k * 0.94), f, w, h }];
  if (s === 'flag') {
    return [{ t: 'l', d: [[-0.5, -1], [-0.5, 1.05]].map(at), w: r1(Math.max(w, k * 0.17)) },
      { t: 'p', d: [[-0.5, -1], [0.95, -0.42], [-0.5, 0.16]].map(at), f, w, h }];
  }
  return [{ t: 'p', d: OUTLINE[s].map(at), f, w, h }];
}

const COUNT_AT = {
  1: [[50, 50]],
  2: [[30, 50], [70, 50]],
  3: [[50, 29], [29, 68], [71, 68]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[23, 23], [77, 23], [50, 50], [23, 77], [77, 77]],
  6: [[20, 32], [50, 32], [80, 32], [20, 68], [50, 68], [80, 68]],
};
export const MAX_COUNT = 6;
const PLACE = [[15, 15], [50, 15], [85, 15], [85, 50], [85, 85], [50, 85], [15, 85], [15, 50]];
// strokes of an overlay drawing: four sides, two diagonals, two middle lines
const STROKE = [[[14, 14], [86, 14]], [[86, 14], [86, 86]], [[86, 86], [14, 86]], [[14, 86], [14, 14]], [[14, 14], [86, 86]], [[86, 14], [14, 86]], [[50, 14], [50, 86]], [[14, 50], [86, 50]]];
export const LAYER_SIZE = { lines: 8, dots: 9, petal: 8, in: 4 };

export function tilePrims(t) {
  switch (t.k) {
    case 'badge': return [
      ...shape(t.o, { k: t.o === 'square' ? 52 : 45, f: 'wash' }),
      ...shape(t.s, { f: t.f, r: t.r || 0, k: t.o === 'diamond' ? 20 : 23, h: 7.5 }),
    ];
    case 'count': return COUNT_AT[t.n].flatMap(([x, y]) => shape(t.s, { f: t.f, x, y, k: 14.5, w: 3.4, h: 6 }));
    case 'card': {
      if (!t.b) return shape(t.s, { f: t.f, r: t.r, k: 41 });
      return [...shape(t.s, { f: t.f, r: t.r, y: 39, k: 33 }), ...range(t.b).map((i) => ({ t: 'c', x: 50 + 19 * (i - (t.b - 1) / 2), y: 89, r: 6.5, f: 'ink', w: 0 }))];
    }
    case 'nest': {
      const [cos, sin] = [Math.cos(t.or * RAD), Math.sin(t.or * RAD)];
      const turn = ([a, b]) => [r1(50 + a * cos - b * sin), r1(50 + a * sin + b * cos)];
      const inner = shape(t.s, { f: t.f, r: t.ir, k: 23, h: 7.5 });
      if (t.v === 'ball') {
        const [x, y] = turn([0, -36]);
        return [{ t: 'c', x: 50, y: 50, r: 46, f: 'wash', w: 4 }, { t: 'c', x, y, r: 7.5, f: 'ink', w: 0 }, ...inner];
      }
      const c = [[-41, -41], [41, -41], [41, 41], [-41, 41]].map(turn);
      if (t.v === 'bar') return [{ t: 'p', d: c, f: 'wash', w: 4 }, { t: 'l', d: [c[0], c[1]], w: 13 }, ...inner];
      return [{ t: 'l', d: [c[1], c[2], c[3], c[0]], w: 7 }, ...inner];
    }
    case 'orbit': {
      const [x, y] = PLACE[t.p];
      const out = [...shape(t.s, { f: t.f, k: 17, h: 6.5 }), { t: 'c', x, y, r: 10.5, f: 'ink', w: 0 }];
      if (t.q !== undefined) out.push(...shape('diamond', { f: 'white', x: PLACE[t.q][0], y: PLACE[t.q][1], k: 11.5 }));
      return out;
    }
    case 'segs': {
      if (t.v === 'lines') return t.on.map((q) => ({ t: 'l', d: STROKE[q], w: 6 }));
      if (t.v === 'dots') return range(9).map((q) => ({ t: 'c', x: 21 + 29 * (q % 3), y: 21 + 29 * Math.floor(q / 3), r: 11, f: t.on.includes(q) ? 'solid' : 'white', w: 3.4 }));
      const petal = arc(0, 0, 1, 0, 340, 17);
      const out = t.on.map((q) => {
        const [c, s] = [Math.cos(q * 45 * RAD), Math.sin(q * 45 * RAD)];
        return { t: 'p', d: petal.map(([u, v]) => [8 * u, -36 + 11.5 * v]).map(([u, v]) => [r1(50 + u * c - v * s), r1(50 + u * s + v * c)]), f: 'solid', w: 3 };
      });
      if (t.in) {
        for (const q of range(4)) out.push({ t: 'p', d: [[50, 50], ...arc(50, 50, 20, q * 90, q * 90 + 90, 6)].map(([x, y]) => [r1(x), r1(y)]), f: t.in.includes(q) ? 'ink' : 'white', w: 3 });
      } else if (t.s) out.push(...shape(t.s, { f: t.f, k: 18, h: 6.5 }));
      else out.push({ t: 'c', x: 50, y: 50, r: 5, f: 'ink', w: 0 });
      return out;
    }
    default: throw new Error('bad tile ' + t.k);
  }
}

// one carpet cell of `size` units whose top left corner is x, y
export function cellPrims(c, x, y, size) {
  const [a, b] = [x + size, y + size];
  const paper = { t: 'p', d: [[x, y], [a, y], [a, b], [x, b]], f: 'white', w: 1.6 };
  const w = size * 0.055;
  if (c.m === 'shape') {
    const mid = { x: x + size / 2, y: y + size / 2 };
    const ring = c.ring ? [{ t: 'c', ...mid, r: size * 0.43, f: 'wash', w }] : [];
    return [paper, ...ring, ...shape(c.s, { ...mid, f: c.f, k: size * (c.ring ? 0.23 : 0.31), w, h: size * 0.13 })];
  }
  const corner = [[x, y], [a, y], [a, b], [x, b]];
  const at = (i) => corner[mod(i, 4)];
  if (c.m === 'tri') return [paper, { t: 'p', d: [at(c.r), at(c.r + 1), at(c.r - 1)], f: c.f, w, h: size * 0.17 }];
  const [cx, cy] = at(c.r);
  const from = [90, 180, 270, 0][c.r];
  return [paper, { t: 'p', d: [[cx, cy], ...arc(cx, cy, size * 0.88, from, from + 90, 10)].map(([u, v]) => [r1(u), r1(v)]), f: c.f, w, h: size * 0.17 }];
}
export const piecePrims = (piece, size = 50) => piece.cells.flatMap((c, i) => cellPrims(c, (i % piece.w) * size, Math.floor(i / piece.w) * size, size));

// ---- the picture as samples: 0 paper, 1 solid, 2 stripes, 3 line ------------------------------------------------------------
const INK = { white: 0, wash: 0, solid: 1, stripes: 2, ink: 3 };
function near(x, y, [ax, ay], [bx, by], g) {
  const [dx, dy] = [bx - ax, by - ay];
  const L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
  return (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2 <= g * g;
}
function box(q) {
  const g = q.w / 2;
  if (q.t === 'c') return [q.x - q.r - g, q.y - q.r - g, q.x + q.r + g, q.y + q.r + g];
  const [xs, ys] = [q.d.map((p) => p[0]), q.d.map((p) => p[1])];
  return [Math.min(...xs) - g, Math.min(...ys) - g, Math.max(...xs) + g, Math.max(...ys) + g];
}
function hit(q, [x0, y0, x1, y1], x, y) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return -1;
  const g = q.w / 2;
  if (q.t === 'c') {
    const d = Math.hypot(x - q.x, y - q.y);
    if (d > q.r + g) return -1;
    return g && d >= q.r - g ? 3 : INK[q.f];
  }
  const { d } = q;
  const n = d.length;
  for (let i = 0; i < (q.t === 'l' ? n - 1 : n); i++) if (near(x, y, d[i], d[(i + 1) % n], g)) return 3;
  if (q.t === 'l') return -1;
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    if (d[i][1] > y !== d[j][1] > y && x < ((d[j][0] - d[i][0]) * (y - d[i][1])) / (d[j][1] - d[i][1]) + d[i][0]) inside = !inside;
  }
  return inside ? INK[q.f] : -1;
}
const cache = new Map();
export function raster(token) {
  const key = JSON.stringify(token);
  if (cache.has(key)) return cache.get(key);
  const prims = (token.cells ? piecePrims(token) : tilePrims(token)).reverse().map((q) => [q, box(q)]);
  const out = [];
  for (let y = 2.05; y < 100; y += 4) for (let x = 2.05; x < 100; x += 4) {
    let v = 0;
    for (const [q, b] of prims) { const h = hit(q, b, x, y); if (h >= 0) { v = h; break; } }
    out.push(v);
  }
  if (cache.size > 5000) cache.clear();
  cache.set(key, out);
  return out;
}
// the share of the picture in which two tokens differ (0 = the same drawing)
export function pictureDiff(a, b) {
  const [p, q] = [raster(a), raster(b)];
  return p.filter((v, i) => v !== q[i]).length / p.length;
}
