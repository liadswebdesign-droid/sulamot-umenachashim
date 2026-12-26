// The rules. Pure functions: (state, library, …) → a new state, plus an event that tells the screen what to celebrate.
import { check } from './answers.js';
import { climb, LADDER, newBoard, slide } from './board.js';
import { dailyId } from './daily.js';
import { clashes, pickRiddle } from './pools.js';
import { shuffle } from './util.js';
import { KINDS } from './library.js';

export const ROUND = 5;
const LEVELS = [[1, 1, 1, 2, 2], [1, 1, 2, 2, 3], [1, 2, 2, 3, 3]]; // first round, then the two that alternate
const COMEBACK = 8; // riddles until a "show me" riddle returns
export const TITLES = [0, 5, 15, 30, 50, 80, 120, 170, 230, 300, 400, 500, 750, 1000]; // solved riddles per title

const MARBLE = { words: 'w', series: 's', shapes: 'h', logic: 'l', traps: 't' };

// play = { mode: 'round'|'daily'|'bonus'|'review'|'qa', i, total, queue: ids or [], kinds, ids, pips: ['solved'|'shown'], cur, over, date?, jar: marbles at the start }
// cur  = { id, tries: ['wrong'|'trap'|'right'], picks: [answers given], hints, golden, done: null|'solved'|'shown', draft? (typed so far) }
const makePlay = (mode, total, extra = {}) => ({ mode, i: 0, total, queue: [], kinds: [], ids: [], pips: [], cur: null, over: false, bonus: false, jar: 0, ...extra });
const makeCur = (id, golden = false) => ({ id, tries: [], picks: [], hints: 0, golden, done: null });

export const activeKey = (state) => (state.side ? 'side' : 'round');
export const active = (state) => state[activeKey(state)];
export const titleIndex = (solved) => TITLES.filter((n) => solved >= n).length - 1;
export const toNextTitle = (solved) => { const n = TITLES.find((x) => x > solved); return n === undefined ? null : n - solved; };

const firstTry = (cur) => cur.tries.every((x) => x === 'right');

function show(s, lib, key, id, golden = false) {
  const play = s[key];
  s.serial += 1;
  if (!id.startsWith('g:')) s.seen[id] = s.serial;
  s.lastType = lib.get(id).type;
  play.ids.push(id);
  play.cur = makeCur(id, golden);
}

// Make sure a riddle is on the table: start a round, deal the next riddle, or replace one that no longer exists.
export function deal(state, lib, rnd = Math.random) {
  const s = structuredClone(state);
  let key = activeKey(s);
  if (key === 'side' && s.side.cur && !lib.get(s.side.cur.id)) { s.side = null; key = 'round'; }
  if (key === 'round' && (!s.round || s.round.over)) {
    const kinds = s.rounds === 0 ? ['words', 'traps', 'shapes', 'series', 'logic'] : shuffle(KINDS, rnd);
    s.round = makePlay('round', ROUND, { kinds, jar: s.marbles.length });
  }
  const play = s[key];
  if (play.cur && lib.get(play.cur.id)) return s;
  if (key === 'side') {
    const id = play.queue.find((x) => !play.ids.includes(x) && lib.get(x));
    if (!id) { s.side = null; return deal(s, lib, rnd); }
    show(s, lib, key, id);
    return s;
  }
  const inRound = play.ids.map(lib.get);
  // a "show me" riddle whose time has come takes one place in the round, never the first
  const back = play.i > 0 && !play.comeback && s.board.gold !== 'pending'
    && s.missed.find((m) => m.due <= s.serial && lib.get(m.id) && lib.get(m.id).type !== s.lastType && !clashes(lib.get(m.id), inRound));
  if (back) {
    play.comeback = true;
    show(s, lib, key, back.id);
    return s;
  }
  const golden = s.board.gold === 'pending';
  const used = inRound.map((x) => x?.kind);
  const kinds = [...play.kinds.filter((k) => !used.includes(k)), ...play.kinds.filter((k) => used.includes(k))];
  const level = golden ? 3 : (s.rounds === 0 ? LEVELS[0] : LEVELS[1 + ((s.rounds + 1) % 2)])[play.i] ?? 2;
  const got = pickRiddle(lib, s, { kinds, level, lastType: s.lastType, inRound, before: s.before.map(lib.get), tapOnly: s.serial === 0 }, rnd);
  if (!got) return s;
  for (const id of got.forget) delete s.seen[id];
  show(s, lib, key, got.id, golden);
  return s;
}

// result: 'empty' | 'almost' | 'wrong' | 'trap' | 'right'
export function answer(state, lib, input, rnd = Math.random) {
  const s = structuredClone(state);
  const play = active(s);
  const cur = play.cur;
  const item = lib.get(cur.id);
  let result = check(item, input);
  if (cur.done || result === 'empty' || result === 'almost') return { state, result: cur.done ? 'empty' : result, event: null };
  if (result === 'trap' && cur.tries.includes('trap')) result = 'wrong'; // the snake bites once per riddle
  // the same answer again (a double tap, a second press) is not a second miss
  if (result !== 'right' && cur.picks.includes(input)) return { state, result: item.answerType === 'choice' ? 'empty' : 'wrong', event: null };

  const clean = firstTry(cur);
  cur.picks.push(input);
  cur.tries.push(result);
  if (result !== 'right') {
    if (clean) s.combo = Math.floor(s.combo / 2);
    if (result === 'wrong') return { state: s, result, event: null };
    const move = slide(s.board);
    s.board = move.board;
    return { state: s, result, event: { type: 'slide', from: move.from, to: move.to } };
  }

  cur.done = 'solved';
  const before = titleIndex(s.solved);
  s.solved += 1;
  if (clean) s.combo += 1;
  s.best = Math.max(s.best, s.combo);
  s.missed = s.missed.filter((m) => m.id !== cur.id);

  const ladder = cur.golden || (item.level === 3 && clean);
  if (cur.golden) s.board.gold = 'done';
  const move = climb(s.board, ladder ? LADDER : 1);
  s.board = move.board;
  const theme = s.board.n;

  let gain = clean && !cur.hints ? 3 : cur.tries.length + cur.hints <= 2 ? 2 : 1;
  if (cur.golden || play.mode === 'bonus') gain *= 2;
  const marbles = (cur.golden ? 'g' : MARBLE[item.kind]).repeat(gain);
  s.marbles += marbles;
  if (move.finished) s.board = newBoard(theme + 1, rnd); // hatched: on to the next board
  const event = {
    type: 'solve', from: move.from, to: move.to, ladder, gold: move.gold, hatch: move.finished, board: theme,
    marbles, combo: s.combo, clean, level: item.level, golden: cur.golden,
    title: titleIndex(s.solved) > before ? titleIndex(s.solved) : null,
  };
  return { state: s, result, event };
}

export function hint(state, lib) {
  const s = structuredClone(state);
  const cur = active(s).cur;
  if (!cur.done) cur.hints = Math.min(cur.hints + 1, lib.get(cur.id).hints.length);
  return s;
}

// "Show me": always allowed, costs the combo half its height, and the riddle comes back later.
export function reveal(state) {
  const s = structuredClone(state);
  const cur = active(s).cur;
  if (cur.done) return state;
  if (firstTry(cur)) s.combo = Math.floor(s.combo / 2);
  cur.done = 'shown';
  if (cur.golden) s.board.gold = 'done';
  s.missed = [...s.missed.filter((m) => m.id !== cur.id), { id: cur.id, due: s.serial + COMEBACK }];
  return s;
}

// Put the finished riddle away. When it was the last one, play.over turns true and the end screen shows.
export function finish(state, rnd = Math.random) {
  const s = structuredClone(state);
  const play = active(s);
  if (!play.cur?.done) return state;
  const { id, tries, hints, done } = play.cur;
  play.pips.push(done);
  if (play.mode === 'daily') s.daily[play.date] = { id, tries, hints, solved: done === 'solved' };
  play.cur = null;
  play.i += 1;
  if (play.i >= play.total) {
    play.over = true;
    if (play.mode === 'round') {
      s.rounds += 1;
      s.before = play.ids;
      play.bonus = s.rounds > 1 && rnd() < 0.3;
    }
  }
  return s;
}

// ---- visits beside the round ----------------------------------------------------------------------------------------
export function startDaily(state, lib, date) {
  const id = dailyId(lib.byKind, date);
  return id ? { ...state, side: makePlay('daily', 1, { queue: [id], date, jar: state.marbles.length }) } : state;
}
export function startReview(state, lib) {
  const queue = [];
  for (const { id } of state.missed) if (queue.length < ROUND && lib.get(id) && !clashes(lib.get(id), queue.map(lib.get))) queue.push(id);
  return queue.length ? { ...state, side: makePlay('review', queue.length, { queue, jar: state.marbles.length }) } : state;
}
export function startBonus(state, lib, rnd = Math.random) {
  const got = pickRiddle(lib, state, { kinds: shuffle(['traps', 'words'], rnd), level: 2, lastType: state.lastType, inRound: (state.round?.ids || []).map(lib.get) }, rnd);
  return got ? { ...state, side: makePlay('bonus', 1, { queue: [got.id], jar: state.marbles.length }) } : state;
}
export const startOne = (state, id) => ({ ...state, side: makePlay('qa', 1, { queue: [id] }) });
export const leaveSide = (state) => ({ ...state, side: null });

// Opening the app: whatever was finished but not put away is put away quietly.
export function settle(state, rnd = Math.random) {
  let s = state;
  if (s.side?.over) s = leaveSide(s);
  if (active(s)?.cur?.done) s = finish(s, rnd);
  return s.side?.over ? leaveSide(s) : s;
}

// Now and then a visitor crosses the board with a button: only after a plain solve, never twice in a short while.
const VISIT_GAP = 6;
export function visit(state, event, visitors, rnd = Math.random) {
  if (event.ladder || event.gold || event.hatch || event.title !== null || state.solved - state.lastVisit < VISIT_GAP || rnd() > 0.22) return { state, visitor: null };
  return { state: { ...state, lastVisit: state.solved }, visitor: visitors[Math.floor(rnd() * visitors.length)] };
}
export const takeGift = (state, rnd = Math.random) => ({ ...state, marbles: state.marbles + 'wshlt'[Math.floor(rnd() * 5)] });
