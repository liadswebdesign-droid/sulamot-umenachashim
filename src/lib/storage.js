// One saved object under `rd:state`. The origin is shared with another app, so every key of ours starts with `rd:`.
import { isObject } from './util.js';
import { newBoard } from './board.js';

export const KEY = 'rd:state';
export const VERSION = 1;

export const fresh = (rnd = Math.random) => ({
  v: VERSION,
  host: null, // 'm' | 'f'
  sound: true, // sounds and vibration
  serial: 0, // riddles shown so far
  seen: {}, // written riddle id → serial at which it was shown
  solved: 0,
  missed: [], // [{ id, due }]: "show me" riddles, back in a round once serial reaches due
  lastType: null,
  rounds: 0,
  round: null, // see lib/game.js
  before: [], // ids of the round before
  side: null, // a daily / bonus / review visit; the round waits underneath
  scene: null, // what the result screen shows: { kind, event, board }
  board: newBoard(0, rnd),
  marbles: '', // the jar of buttons, one letter each: w s h l t, g = golden
  combo: 0,
  best: 0,
  daily: {}, // 'YYYY-MM-DD' → { id, tries, hints, solved }
  lastParty: null,
  lastVisit: 0,
});

// Any stored value → a state the app can run on. Fields of the wrong shape fall back one by one; the rest is kept.
export function migrate(raw, rnd = Math.random) {
  const base = fresh(rnd);
  if (!isObject(raw)) return base;
  const out = { ...base };
  const count = (v) => Number.isInteger(v) && v >= 0;
  const test = {
    host: (v) => v === 'm' || v === 'f',
    sound: (v) => typeof v === 'boolean',
    serial: count, solved: count, rounds: count, combo: count, best: count, lastVisit: count,
    seen: isObject,
    lastType: (v) => typeof v === 'string',
    lastParty: (v) => typeof v === 'string',
    round: isPlay, side: isPlay,
    board: isBoard,
    scene: (x) => isObject(x) && ['solve', 'trap', 'shown'].includes(x.kind) && isBoard(x.board) && (x.kind === 'shown' || isObject(x.event)),
    marbles: (v) => typeof v === 'string',
  };
  for (const k of Object.keys(test)) if (test[k](raw[k])) out[k] = raw[k];
  out.marbles = out.marbles.replace(/[^wshltg]/g, '');
  if (Array.isArray(raw.before)) out.before = raw.before.filter((id) => typeof id === 'string');
  if (Array.isArray(raw.missed)) out.missed = raw.missed.filter((m) => isObject(m) && typeof m.id === 'string' && count(m.due));
  if (isObject(raw.daily)) {
    out.daily = Object.fromEntries(Object.entries(raw.daily)
      .filter(([k, r]) => /^\d{4}-\d\d-\d\d$/.test(k) && isObject(r) && Array.isArray(r.tries) && typeof r.solved === 'boolean')
      .sort(([a], [b]) => (a < b ? -1 : 1)).slice(-60));
  }
  return out;
}
const isBoard = (b) => isObject(b) && Number.isInteger(b.n) && b.n >= 0 && Number.isInteger(b.pos) && b.pos >= 1 && b.pos <= 20 && Number.isInteger(b.golden) && ['hidden', 'pending', 'done'].includes(b.gold);
const isPlay = (p) => isObject(p) && typeof p.mode === 'string' && Number.isInteger(p.i) && Number.isInteger(p.total) && ['pips', 'queue', 'ids', 'kinds'].every((k) => Array.isArray(p[k]))
  && (p.cur === null || (isObject(p.cur) && typeof p.cur.id === 'string' && Array.isArray(p.cur.tries) && Array.isArray(p.cur.picks)));

// Blocked or full storage must never stop the game: it then runs without remembering.
export function load() {
  try {
    return migrate(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return fresh();
  }
}
export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* not saved */
  }
}
