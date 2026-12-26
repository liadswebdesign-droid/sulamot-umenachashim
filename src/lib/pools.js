// Which riddle comes next. Nothing repeats until its pool is used up; two riddles of one type never touch.
import { plain } from './answers.js';
import { pick, shuffle } from './util.js';

// Too alike to meet in one round.
const APART = [['t-025', 't-026'], ['s-006', 's-007'], ['s-044', 's-058']];
const RECENT = 25; // after a pool starts over, its last riddles still wait this long

export const twins = (id) => APART.filter((p) => p.includes(id)).flatMap((p) => p.filter((x) => x !== id));
// Only words are compared: many riddles share a small number as their answer.
const wordAnswer = (x) => (x && x.answerType === 'text' ? plain(x.answer) : null);

const sameIdea = (a, b) => !!a.idea && a.idea === b.idea;
export const oldIdea = (item, before) => before.some((o) => o && sameIdea(item, o));
export function clashes(item, others) {
  const w = wordAnswer(item);
  return others.some((o) => o && (o.id === item.id || sameIdea(o, item) || twins(item.id).includes(o.id) || (w !== null && w === wordAnswer(o))));
}

// levels to try, nearest first, the easier one before the harder
const nearest = (level) => [1, 2, 3].sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || a - b);

// want = { kinds: preferred order, level, lastType, inRound: items already in this round, before: items of the round before, tapOnly }
// → { id, forget: ids to drop from `seen` because their pool starts over }
export function pickRiddle(lib, state, want, rnd) {
  // the ideas of the round before are avoided too, as long as any pool allows it
  return deal(lib, state, want, rnd, want.before || []) || deal(lib, state, want, rnd, []) || anything(lib, want, rnd);
}

function deal(lib, state, want, rnd, before) {
  const waiting = new Set(state.missed.map((m) => m.id));
  const fits = (x) => x.type !== want.lastType && !waiting.has(x.id) && !clashes(x, want.inRound) && !oldIdea(x, before);
  const from = (list) => {
    for (const level of nearest(want.level)) {
      const c = list.filter((x) => x.level === level && fits(x));
      if (c.length) return pick(c, rnd).id;
    }
    return null;
  };

  for (const kind of want.kinds) {
    const all = lib.byKind[kind] || [];
    if (want.tapOnly) {
      const id = from(all.filter((x) => !state.seen[x.id] && x.answerType === 'choice'));
      if (id) return { id, forget: [] };
      continue;
    }
    const id = from(all.filter((x) => !state.seen[x.id]));
    if (id) return { id, forget: [] };
    const codes = lib.codes[kind];
    if (codes?.length) {
      // a new seed every time, so generated riddles never repeat
      for (const [n, code] of shuffle(codes, rnd).entries()) {
        const x = lib.get(`g:${code}:${want.level}:${(state.serial + 1) * 10 + n}`);
        if (x && x.type !== want.lastType) return { id: x.id, forget: [] };
      }
    }
    if (all.length && all.every((x) => state.seen[x.id])) {
      const again = from(all.filter((x) => state.seen[x.id] <= state.serial - RECENT));
      if (again) return { id: again, forget: all.filter((x) => state.seen[x.id] <= state.serial - RECENT).map((x) => x.id) };
    }
  }
  return want.tapOnly ? deal(lib, state, { ...want, tapOnly: false }, rnd, before) : null;
}

// Every rule cannot be kept (a tiny library): anything playable rather than nothing.
function anything(lib, want, rnd) {
  const any = Object.values(lib.byKind).flat();
  const calm = any.filter((x) => x.type !== want.lastType);
  return any.length ? { id: pick(calm.length ? calm : any, rnd).id, forget: [] } : null;
}
