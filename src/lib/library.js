// All riddles: the written ones from content/*.json plus the generator, behind get(id).
import { loadGenerator } from '../gen-adapter.js';

export const KINDS = ['words', 'series', 'shapes', 'logic', 'traps'];
const TYPES = ['choice', 'number', 'text'];

// A riddle that cannot be played is left out instead of breaking the game.
export function playable(x) {
  return !!x && typeof x.id === 'string' && KINDS.includes(x.kind) && typeof x.type === 'string' && [1, 2, 3].includes(x.level)
    && typeof x.prompt === 'string' && TYPES.includes(x.answerType) && Array.isArray(x.hints) && typeof x.explain === 'string'
    && (x.answerType === 'choice' ? Array.isArray(x.options) && x.options.length > 1 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.length
      : x.answerType === 'number' ? typeof x.answer === 'number' : typeof x.answer === 'string' && x.answer !== '');
}

const GEN_ID = /^g:([a-z]+):([123]):(\d+)$/;

export function makeLibrary(written, gen = null) {
  const byId = new Map();
  for (const x of written) if (playable(x) && !byId.has(x.id)) byId.set(x.id, x);
  const byKind = Object.fromEntries(KINDS.map((k) => [k, [...byId.values()].filter((x) => x.kind === k)]));
  const made = new Map(); // the last few generated riddles: the screen asks for the same one many times
  const get = (id) => {
    if (byId.has(id)) return byId.get(id);
    if (made.has(id)) return made.get(id);
    const m = GEN_ID.exec(id);
    if (!m || !gen) return null;
    try {
      const x = { ...gen.generate(m[1], Number(m[2]), Number(m[3])), id };
      if (!playable(x)) return null;
      if (made.size > 20) made.clear();
      made.set(id, x);
      return x;
    } catch {
      return null;
    }
  };
  return { byKind, get, codes: gen ? gen.codes : {}, Figure: gen ? gen.Figure : null };
}

const files = import.meta.glob('../../content/*.json');
export async function loadLibrary() {
  const [gen, ...lists] = await Promise.all([loadGenerator(), ...Object.values(files).map((f) => f())]);
  return makeLibrary(lists.flatMap((m) => (Array.isArray(m.default) ? m.default : [])), gen);
}
