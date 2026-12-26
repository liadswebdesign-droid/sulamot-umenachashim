// Seeded random numbers (mulberry32): the same seed always builds the same riddle.
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)); // both ends included
  const pick = (list) => list[Math.floor(next() * list.length)];
  const shuffle = (list) => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { next, int, pick, shuffle, some: (list, n) => shuffle(list).slice(0, n), chance: (p) => next() < p };
}

export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const mod = (a, n) => ((a % n) + n) % n;

// What a generator needs to know about the riddle it builds. `s` = its own random seed, so that one seed gives unrelated
// riddles in different codes and levels.
export function context(code, level, seed) {
  let s = seed >>> 0;
  for (const c of `${code}${level}`) s = Math.imul(s ^ c.charCodeAt(0), 0x5bd1e995) ^ (s >>> 13);
  return { code, level, seed, s: (s ^ (s >>> 15)) >>> 0 };
}

// One of several wordings, by the seed (never by the draw, so the wording says nothing about the riddle).
export const wording = (ctx, list) => list[(ctx.s >>> 5) % list.length];

// Draw until `build(r)` accepts (a build returns null when its draw is ambiguous, too large or too plain).
export function draw({ code, level, seed, s }, build) {
  const r = rng(s);
  for (let i = 0; i < 4000; i++) {
    const out = build(r);
    if (out) return out;
  }
  throw new Error(`${code}, level ${level}: no riddle for seed ${seed}`);
}
