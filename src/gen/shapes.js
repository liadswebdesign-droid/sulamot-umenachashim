// Endless shape riddles for adults. Every item is plain JSON in the CONTRACT.md shape, with `figure` and with `options`
// as figures (see draw.js for the tokens). Read from left to right.
//   mx  a 3x3 table, each feature with its own rule        mv  a 3x3 table where pieces walk round the cell
//   xr  a 3x3 table of drawings laid over each other       rw  six numbered steps, the rules run in parallel
//   cp  a carpet with a missing piece
// The four options are the right one and its two or three near misses mixed evenly: every value appears in two options (or in
// all four), so the options alone say nothing. A wrong option breaks one rule or two.
import { LAYER_SIZE, MAX_COUNT, pictureDiff } from './draw.js';
import { context, draw, mod, range, wording } from './rng.js';

const OUTER = ['circle', 'square', 'hexagon', 'diamond'];
const SMALL = ['circle', 'square', 'triangle', 'star', 'cross', 'heart'];
const POINTING = ['arrow', 'flag', 'house', 'comb', 'moon'];
const FILLS = ['white', 'solid', 'stripes'];
const TINTS = ['brick', 'leaf', 'mustard'];
const MAX_EXPLAIN = 112; // three lines on a phone of 390 pixels
const MIN_DIFF = 0.02; // options that differ in less than 2% of the picture are too alike

// ---- words ------------------------------------------------------------------------------------------------------------------
const NOUN = {
  o: ['המסגרת', 'כל מסגרת מופיעה', 1], s: ['הצורה', 'כל צורה מופיעה', 1], f: ['המילוי', 'כל סוג מילוי מופיע', 0], b: ['מספר הנקודות', 'כל מספר נקודות מופיע', 0],
  n: ['מספר הצורות', '', 0], r: ['הכיוון', '', 0], or: ['כיוון המסגרת', '', 0], ir: ['כיוון הצורה הפנימית', '', 0], p: ['הכדור', '', 0], q: ['המעוין', '', 0],
};
const TURNS = { r: 'הצורה מסתובבת', or: 'המסגרת מסתובבת', ir: 'הצורה הפנימית מסתובבת' };
const SPINS = { ...TURNS, ir: 'הצורה מסתובבת' };
const clock = (d) => (d > 0 ? 'עם כיוון השעון' : 'נגד כיוון השעון');
const turnBy = (d) => ({ 45: 'שמינית סיבוב', 90: 'רבע סיבוב', 135: 'שלוש שמיניות סיבוב' })[Math.abs(d)];
const places = (d) => ({ 1: 'מקום אחד', 2: 'שני מקומות', 3: 'שלושה מקומות' })[Math.abs(d)];
const jump = (d) => (Math.abs(d) === 1 ? 'מקום אחד' : `${Math.abs(d)} מקומות`);
const moves = (key, d) => (CYCLE[key] === 8 ? `${NOUN[key][0]} זז ${jump(d)} ${sun(d)} בכל צעד` : `${SPINS[key]} ${Math.abs(d)} מעלות ${sun(d)} בכל צעד`);
const sun = (d) => (d > 0 ? 'עם השעון' : 'נגד השעון');
const HOW_MANY = { 2: 'שני', 3: 'שלושה' };
// The explanation says each rule in its short form (`tell`): three rules have to fit into three lines on a phone.
const ONCE = ' פעם אחת בשורה ובעמודה';
function joined(tells) {
  const once = tells.filter((t) => t.endsWith(ONCE));
  const rest = tells.filter((t) => !once.includes(t));
  return `${[...rest, ...(once.length ? [once.map((t) => t.slice(0, -ONCE.length)).join(' ו') + ONCE] : [])].join('; ')}.`;
}
const listed = (names) => `${names.slice(0, -1).join(', ')} ו${names[names.length - 1]}`;

// ---- one item from the right answer and its near misses -------------------------------------------------------------------
// `slips` = one list per rule, the hardest rule first, of functions that turn a token into one with this rule broken.
// Two rules are broken in turn and together (right, A, B, A+B), or three rules in pairs (right, AB, BC, AC). Both sets look the
// same from each of the four options, so neither "the one most like the others" nor "the majority" finds the answer.
const MIXES = { 2: [[[], [0], [1], [0, 1]]], 3: [[[], [0], [1], [0, 1]], [[], [0], [2], [0, 2]], [[], [0, 1], [1, 2], [0, 2]]] };
function finish(r, { code, level, seed }, type, figure, right, slips, wrap, words, valid = () => true) {
  if (slips.some((list) => !list.length) || words.explain.length > MAX_EXPLAIN) return null;
  for (let i = 0; i < 20; i++) {
    const slip = slips.map((list) => r.pick(list));
    const four = r.pick(MIXES[slips.length]).map((broken) => broken.reduce((t, k) => slip[k](t), right));
    if (!four.every(valid) || four.some((a, n) => four.slice(0, n).some((b) => pictureDiff(a, b) < MIN_DIFF))) continue;
    const options = r.shuffle(four);
    return {
      id: `g:${code}:${level}:${seed}`, kind: 'shapes', type, level, ...words, figure,
      answerType: 'choice', options: options.map(wrap), answer: options.indexOf(four[0]), origin: 'original',
    };
  }
  return null;
}
const put = (key, v) => (t) => ({ ...t, [key]: v });

// What the player is asked, by code. Everything reads from left to right.
const ASK = {
  mx: ['איזה ציור משלים את הטבלה?', 'משבצת אחת ברחה מהטבלה. איך היא נראתה?', 'כולם כבר במקום, ורק כיסא אחד ריק. מי אמור לשבת שם?', 'הטבלה הזאת אוהבת סדר, אבל משהו חסר לה. איזה ציור ישמח אותה?'],
  mv: ['איזה ציור משלים את הטבלה?', 'משהו כאן לא מפסיק לטייל מתא לתא. איזה ציור חסר?', 'יש מי שזז ויש מי שמתחלף. עקבו אחרי כולם: מה שייך למקום הריק?', 'הטבלה באמצע ריקוד, ורקדן אחד נעלם. איזה מהציורים הוא?'],
  xr: ['איזה ציור משלים את הטבלה?', 'שני ציורים נפגשים, והשלישי הוא מה שיצא מזה. מה חסר כאן?', 'כמו תרגיל בחשבון, רק בציורים במקום במספרים. איזה ציור חסר?', 'בכל שורה יש שני ציורים ותוצאה אחת. מה שייך למקום הריק?'],
  rw: ['מה יופיע בצעד השישי?', 'חמישה צעדים כבר גלויים. איך ייראה השישי?', 'הסרט נעצר רגע לפני הסוף. מה רואים בתמונה 6?', 'עקבו לפי המספרים, מ־1 עד 5. מה מחכה ב־6?'],
  cp: ['איזו פיסה חסרה בשטיח?', 'מישהו גזר חתיכה מהשטיח. איזו פיסה תסגור את החור?', 'השטיח חזר מהניקוי עם חור. איזו פיסה מתאימה בדיוק?', 'איזה טלאי ייעלם לגמרי בתוך הדוגמה של השטיח?'],
};

// ---- features -----------------------------------------------------------------------------------------------------------------
const CYCLE = { r: 360, or: 360, ir: 360, p: 8, q: 8 };
const TOP = { n: MAX_COUNT, b: 4 };
const same = (list) => list.every((v) => v === list[0]);

// Every value that some simple rule puts in the gap of a 3x3 grid (`v` = nine values, the one at `gap` is ignored).
function readings(key, v, gap) {
  const out = new Set();
  const size = CYCLE[key];
  const norm = (x) => (size ? mod(x, size) : x);
  const numeric = size || TOP[key];
  const lines = [range(3).map((i) => [0, 1, 2].map((j) => 3 * i + j)), range(3).map((j) => [0, 1, 2].map((i) => 3 * i + j))];
  for (const set of lines) {
    const [hole] = set.filter((l) => l.includes(gap));
    const full = set.filter((l) => l !== hole).map((l) => l.map((c) => v[c]));
    const at = hole.indexOf(gap);
    const [x, y] = hole.filter((c) => c !== gap).map((c) => v[c]);
    if (full.every(same) && x === y) out.add(x);
    if (!numeric) continue;
    const step = full.map(([a, b, c]) => [norm(b - a), norm(c - b)]);
    if (step.every(([d, e]) => d === e)) {
      const guess = at === 1 ? [] : [norm(at === 2 ? 2 * y - x : 2 * x - y)];
      if (at === 1) for (const d of new Set(step.map((s) => s[0]))) if (norm(x + 2 * d) === y) guess.push(norm(x + d));
      if (at === 1 && !size && (x + y) % 2 === 0) guess.push((x + y) / 2);
      guess.forEach((g) => out.add(g));
    }
    if (!size) {
      if (full.every(([a, b, c]) => a + b === c)) out.add([y - x, y - x, x + y][at]);
      if (full.every(([a, b, c]) => a - b === c)) out.add([x + y, x - y, x - y][at]);
    }
  }
  const seen = v.filter((_, c) => c !== gap);
  const kinds = [...new Set(seen)];
  if (kinds.length === 3) {
    const once = lines.flat().every((l) => { const s = l.filter((c) => c !== gap).map((c) => v[c]); return new Set(s).size === s.length; });
    const [left] = kinds.filter((k) => seen.filter((x) => x === k).length === 2);
    if (once && left !== undefined) out.add(left);
  }
  return out;
}

// near misses for one feature
function wrongValues(key, right, seen, step) {
  if (CYCLE[key] === 8) return [right - step, right + step, right + 1, right - 1].map((x) => mod(x, 8)).filter((x) => x !== right);
  if (CYCLE[key]) return [right - step, right + step, right + 180].map((x) => mod(x, 360)).filter((x) => x !== right);
  if (TOP[key]) return [right - 1, right + 1, right + 2, right - 2].filter((x) => x >= 1 && x <= TOP[key]).slice(0, 3);
  return [...new Set(seen)].filter((x) => x !== right);
}

// ---- mx, mv: a table --------------------------------------------------------------------------------------------------------
// Looks: the token kind, its features, and how the ones without a rule stay put.
const LOOK = {
  badge: { keys: ['o', 's', 'f'], base: () => ({ k: 'badge' }) },
  turnedBadge: { keys: ['o', 'r', 'f'], base: (r) => ({ k: 'badge', s: r.pick(POINTING) }) },
  count: { keys: ['s', 'n', 'f'], base: () => ({ k: 'count' }) },
  card: { keys: ['r', 'f', 'b'], base: (r) => ({ k: 'card', s: r.pick(POINTING) }) },
  nest: { keys: ['or', 'ir', 'f'], base: (r) => ({ k: 'nest', v: r.pick(['ball', 'bar', 'gate']), s: r.pick(POINTING) }) },
  orbit: { keys: ['p', 'q', 's', 'f'], base: () => ({ k: 'orbit' }) },
};
const still = (r, key) => ({ o: r.pick(OUTER), s: r.pick(SMALL), f: r.pick(FILLS), n: r.int(1, 5), b: undefined, r: 90 * r.int(0, 3), or: 90 * r.int(0, 3), ir: 90 * r.int(0, 3), p: r.int(0, 7), q: undefined })[key];

// The rules one feature can follow in a table: [rule, difficulty].
const RULES = {
  cat: [['row', 1], ['col', 1], ['latin1', 2], ['latin2', 2]],
  n: [['step', 2], ['sum', 3], ['diff', 3]],
  b: [['row', 1], ['col', 1], ['latin1', 2], ['latin2', 2], ['sum', 3]],
  cycle: [['step', 2]],
};
function tableRule(r, key, rule, level) {
  const noun = NOUN[key];
  const things = key === 'b' ? 'הנקודות' : 'הצורות';
  if (rule === 'sum' || rule === 'diff') {
    const top = TOP[key];
    const pairs = range(top).flatMap((a) => range(top).map((b) => [a + 1, b + 1])).filter(([a, b]) => a + b <= top);
    const rows = r.some(pairs, 3).map(([a, b]) => (rule === 'sum' ? [a, b, a + b] : [a + b, a, b]));
    return { at: (i, j) => rows[i][j], say: `בכל שורה, מספר ${things} בתא הימני הוא ${rule === 'sum' ? 'סכום' : 'ההפרש בין'} שני התאים שלשמאלו`, tell: `מספר ${things} מימין הוא ${rule === 'sum' ? 'סכום' : 'הפרש'} שני האחרים` };
  }
  if (rule === 'step') {
    if (key === 'n') {
      const [d, e] = [r.pick([1, -1]), r.pick([0, 1, -1, 2])];
      const a = r.int(1, MAX_COUNT);
      return { step: d, flat: e === 0, at: (i, j) => a + d * j + e * i, say: d > 0 ? 'בכל צעד ימינה נוספת צורה אחת' : 'בכל צעד ימינה יורדת צורה אחת', tell: d > 0 ? 'בכל צעד ימינה עוד צורה אחת' : 'בכל צעד ימינה צורה אחת פחות' };
    }
    const place = CYCLE[key] === 8;
    const d = (place ? r.int(1, 3) : r.pick(level === 1 ? [90] : level === 2 ? [90, 90, 45] : [90, 45, 135])) * r.pick([1, -1]);
    const e = place ? r.int(1, 7) : 90 * r.int(0, 3);
    const a = place ? r.int(0, 7) : 90 * r.int(0, 3);
    const say = place ? `${noun[0]} מתקדם ${places(d)} ${clock(d)} בכל צעד ימינה` : `${TURNS[key]} ${turnBy(d)} ${clock(d)} בכל צעד ימינה`;
    return { step: d, flat: e === 0, at: (i, j) => mod(a + d * j + e * i, CYCLE[key]), say, tell: moves(key, d) };
  }
  const pool = r.some({ o: OUTER, s: SMALL, f: FILLS, b: [1, 2, 3] }[key], 3);
  const at = { row: (i) => pool[i], col: (i, j) => pool[j], latin1: (i, j) => pool[(i + j) % 3], latin2: (i, j) => pool[(i + 2 * j) % 3] }[rule];
  const say = { row: `${noun[0]} ${noun[2] ? 'קבועה' : 'קבוע'} לאורך כל שורה`, col: `${noun[0]} ${noun[2] ? 'קבועה' : 'קבוע'} לאורך כל עמודה` }[rule] || `${noun[1]} פעם אחת בכל שורה ובכל עמודה`;
  const tell = rule === 'row' || rule === 'col' ? `${noun[0]} ${noun[2] ? 'קבועה' : 'קבוע'} ב${rule === 'row' ? 'שורה' : 'עמודה'}` : `${noun[1].replace(/ מופיעה?$/, '').replace('סוג ', '')} פעם אחת בשורה ובעמודה`;
  return { at, say, tell };
}
const kindOf = (key) => (CYCLE[key] ? 'cycle' : key === 'n' || key === 'b' ? key : 'cat');
const tile = (tint) => (t) => ({ k: 'tile', tile: t, tint });
// a square frame at half a quarter turn does not fit into its box, only the round one does
const drawable = (t) => fits(t) && (t.k !== 'orbit' || t.p !== t.q);
const slipsOf = (rules, right, cells) => rules.slice().reverse().map((x) => wrongValues(x.key, right[x.key], cells.map((c) => c[x.key]), x.step).map((v) => put(x.key, v)));
const fits = (t) => t.k !== 'nest' || t.v === 'ball' || t.or % 90 === 0;
const clean = (t) => Object.fromEntries(Object.entries(t).filter(([, v]) => v !== undefined));

function table(ctx, looks, type) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const look = LOOK[r.pick(looks)];
    const active = r.some(look.keys, level === 1 ? 2 : 3);
    if (type === 'gen-movers' && !active.some((k) => CYCLE[k])) return null; // something has to walk
    const base = { ...look.base(r), ...Object.fromEntries(look.keys.filter((k) => !active.includes(k)).map((k) => [k, still(r, k)])) };
    const picked = active.map((key) => [key, ...r.pick(RULES[kindOf(key)])]);
    const hard = picked.reduce((sum, [, , h]) => sum + h, 0);
    if (level === 1 ? hard < 3 || hard > 4 : level === 2 ? hard < 4 || hard > 5 : hard < 5) return null;
    const rules = picked.map(([key, rule]) => ({ key, rule, ...tableRule(r, key, rule, level) }));
    // no two features may move together: rows, columns and both diagonals are used once each
    const lanes = rules.map((x) => (x.rule === 'step' && x.flat ? 'col' : x.rule === 'step' || x.rule === 'sum' || x.rule === 'diff' ? x.key : x.rule));
    if (new Set(lanes).size < lanes.length) return null;
    const cells = range(9).map((c) => clean({ ...base, ...Object.fromEntries(rules.map((x) => [x.key, x.at(Math.floor(c / 3), c % 3)])) }));
    if (cells.some((c) => c.n < 1 || c.n > MAX_COUNT || (c.k === 'orbit' && c.p === c.q) || !fits(c))) return null;
    const gap = level === 3 ? r.int(0, 8) : 8;
    const right = cells[gap];
    if (rules.some((x) => { const fit = readings(x.key, cells.map((c) => c[x.key]), gap); return fit.size !== 1 || !fit.has(right[x.key]); })) return null;
    const tint = r.pick(TINTS);
    const easiest = rules.slice().sort((a, b) => picked.find((p) => p[0] === a.key)[2] - picked.find((p) => p[0] === b.key)[2]);
    const short = joined(easiest.map((x) => x.tell));
    const long = short.replace(/בכל צעד(?! ימינה)/g, 'בכל צעד ימינה'); // when there is room for it
    return finish(r, ctx, type, { k: 'table', cells: cells.map((c, i) => (i === gap ? '?' : c)), tint }, right, slipsOf(easiest, right, cells), tile(tint), {
      prompt: wording(ctx, ASK[ctx.code]),
      hints: [`פועלים כאן ${HOW_MANY[rules.length]} כללים בלי קשר זה לזה. עקבו בכל פעם רק אחרי דבר אחד: ${listed(easiest.map((x) => NOUN[x.key][0]))}.`,
        `${easiest[easiest.length - 1].say}. עכשיו בדקו באותה דרך את ${listed(easiest.slice(0, -1).map((x) => NOUN[x.key][0])).replace(/^ ו/, '')}.`],
      explain: long.length > MAX_EXPLAIN ? short : long,
    }, drawable);
  });
}
const MX = ['badge', 'turnedBadge', 'count', 'card', 'nest'];

// ---- xr: drawings over drawings ---------------------------------------------------------------------------------------------
const OP = {
  or: { of: (a, b) => a || b, tell: 'הציור הימני הוא שני האחרים, זה על זה', say: 'הציור הימני הוא שני הציורים שלשמאלו, מונחים זה על זה' },
  and: { of: (a, b) => a && b, tell: 'בציור הימני נשאר רק המשותף לשני האחרים', say: 'בציור הימני נשאר רק מה שמופיע בשני הציורים שלשמאלו' },
  minus: { of: (a, b) => a && !b, tell: 'הציור הימני הוא הראשון, בלי מה שמופיע בשני', say: 'הציור הימני הוא הציור הראשון, אחרי שמוחקים ממנו את מה שמופיע בשני' },
  xor: { of: (a, b) => a !== b, tell: 'מה שמופיע בשני הציורים נעלם, ומה שמופיע רק באחד נשאר', say: 'מה שמופיע בשני הציורים הראשונים נעלם, ומה שמופיע רק באחד מהם נשאר' },
};
const OP_IN = {
  or: 'ברבעים שבמרכז: רבע כהה באחד משני הציורים הראשונים כהה גם בימני', and: 'ברבעים שבמרכז: כהה רק מה שכהה בשני הציורים הראשונים',
  minus: 'ברבעים שבמרכז: מהראשון מורידים את מה שכהה בשני', xor: 'ברבעים שבמרכז: כהה מה שכהה בדיוק באחד משני הציורים הראשונים',
};
const TELL_IN = {
  or: 'ברבעים שבמרכז כהה כל מה שכהה באחד מהם', and: 'ברבעים שבמרכז כהה רק מה שכהה בשניהם',
  minus: 'ברבעים שבמרכז מורידים מהראשון את הכהה בשני', xor: 'ברבעים שבמרכז כהה מה שכהה בדיוק באחד מהם',
};
// do these pairs of drawings show each case (a part in both, in one, in the other, in none) at least `need` times?
const allCases = (pairs, all, need) => [[true, true], [true, false], [false, true], [false, false]]
  .every(([x, y]) => pairs.reduce((n, [a, b]) => n + all.filter((q) => a.includes(q) === x && b.includes(q) === y).length, 0) >= need);
function layer(r, name, op, linked) {
  const size = LAYER_SIZE[name];
  const all = range(size);
  const join = (a, b, o = op) => all.filter((q) => OP[o].of(a.includes(q), b.includes(q)));
  const some = () => r.some(all, name === 'in' ? r.int(1, 3) : r.int(3, size === 9 ? 5 : 5)).sort((x, y) => x - y);
  const rows = range(3).map(() => { const [a, b] = [some(), some()]; return [a, b, join(a, b)]; });
  if (linked) { // the same rule also runs down the columns
    rows[2] = [0, 1, 2].map((j) => join(rows[0][j], rows[1][j]));
  }
  const bad = name === 'in' ? (s) => s.length === 4 : (s) => s.length < 2 || s.length > 6;
  if (rows.flat().some(bad) || rows.some(([a, b, c]) => [`${a}`, `${b}`].includes(`${c}`) || `${a}` === `${b}`)) return null;
  // the two full rows show what happens to every combination, at least twice (once in the small centre)
  if (!allCases(rows.slice(0, 2), all, name === 'in' ? 1 : 2)) return null;
  // no function of the two upper cells may explain the columns and lead somewhere else
  const seen = {};
  const down = [0, 1].every((j) => all.every((q) => { const k = `${rows[0][j].includes(q)}${rows[1][j].includes(q)}`; const v = rows[2][j].includes(q); if (k in seen && seen[k] !== v) return false; seen[k] = v; return true; }));
  if (down && !linked) return null;
  return { rows, all, others: Object.keys(OP).filter((o) => o !== op).map((o) => join(rows[2][0], rows[2][1], o)) };
}
const lucky = (f) => { for (;;) { const x = f(); if (x) return x; } }; // every rule and drawing has layers that pass
function overlay(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const plan = level === 1 ? 'one' : level === 2 ? r.pick(['one', 'centre']) : r.pick(['two', 'two', 'centre2', 'linked']);
    const v = plan === 'one' || plan === 'linked' ? r.pick(['lines', 'dots', 'petal']) : 'petal';
    const op = level === 1 ? r.pick(['or', 'and', 'minus']) : plan === 'one' || plan === 'linked' ? 'xor' : r.pick(['or', 'and', 'minus', 'xor', 'xor']);
    const main = lucky(() => layer(r, v, op, plan === 'linked'));
    const gap = plan === 'linked' ? r.int(0, 8) : 8;
    const [gi, gj] = [Math.floor(gap / 3), gap % 3];
    if (plan === 'linked') { // wherever the gap is, the other rows and the other columns must show every case
      const but = (k) => [0, 1, 2].filter((x) => x !== k);
      if (!allCases(but(gi).map((i) => but(gj).map((j) => main.rows[i][j])), main.all, 1) || !allCases(but(gj).map((j) => but(gi).map((i) => main.rows[i][j])), main.all, 1)) return null;
    }
    const extra = {}; // feature → (row, column) → value
    const says = [OP[op].say];
    const tells = [OP[op].tell];
    const inner = plan === 'two' ? r.pick(Object.keys(OP).filter((o) => o !== op)) : null;
    const pie = inner && lucky(() => layer(r, 'in', inner));
    if (pie) { extra.in = (i, j) => pie.rows[i][j]; says.push(OP_IN[inner]); tells.push(TELL_IN[inner]); }
    if (plan.startsWith('centre')) {
      const b = r.pick(['latin1', 'latin2']);
      const S = tableRule(r, 's', b, level);
      extra.s = S.at;
      says.push(S.say.replace('כל צורה', 'כל צורה מרכזית'));
      tells.push(S.tell.replace('כל צורה', 'כל צורה מרכזית'));
      if (plan === 'centre2') { const F = tableRule(r, 'f', b === 'latin1' ? 'latin2' : 'latin1', level); extra.f = F.at; says.push(F.say); tells.push(F.tell); }
      else { const f = r.pick(FILLS); extra.f = () => f; }
    }
    const at = (c) => ({ k: 'segs', v, on: main.rows[Math.floor(c / 3)][c % 3], ...Object.fromEntries(Object.entries(extra).map(([k, f]) => [k, f(Math.floor(c / 3), c % 3)])) });
    const cells = range(9).map(at);
    const right = cells[gap];
    // the result of another rule first, then one part too many or too few; as sets of parts to turn over
    const near = (set, all, wrong) => [...wrong.map((w) => all.filter((q) => w.includes(q) !== set.includes(q))).filter((m) => m.length), ...r.some(all, 2).map((q) => [q])];
    const turnOver = (key) => (m) => (t) => ({ ...t, [key]: [...t[key].filter((q) => !m.includes(q)), ...m.filter((q) => !t[key].includes(q))].sort((x, y) => x - y) });
    const mistaken = plan === 'linked' ? [cells[gj ? gap - 1 : gap + 1].on, cells[gi ? gap - 3 : gap + 3].on] : r.shuffle([...main.others, main.rows[2][1]]);
    const slips = [near(right.on, main.all, mistaken).map(turnOver('on'))];
    if (pie) slips.push(near(right.in, pie.all, r.shuffle(pie.others)).map(turnOver('in')));
    if (extra.s) slips.push(SMALL.filter((s) => s !== right.s && cells.some((c) => c.s === s)).map((s) => put('s', s)));
    if (plan === 'centre2') slips.push(FILLS.filter((f) => f !== right.f).map((f) => put('f', f)));
    if (slips.length === 1) slips.push(slips[0]); // one rule only: two different mistakes in the same drawing
    const tint = r.pick(TINTS);
    const part = { lines: 'קו אחד', dots: 'נקודה אחת', petal: 'עלה אחד' }[v];
    const hint1 = plan === 'linked' ? `הסתכלו על ${part} בכל פעם, ועקבו אחריו לאורך שורה שלמה. אותו כלל עובד גם בעמודות.` : `בכל שורה, הציור הימני נולד משני הציורים שלשמאלו. עקבו אחרי ${part} בכל פעם.`;
    return finish(r, ctx, 'gen-overlay', { k: 'table', cells: cells.map((c, i) => (i === gap ? '?' : c)), tint }, right, slips, tile(tint), {
      prompt: wording(ctx, ASK.xr),
      hints: [hint1.replace('אחריו', v === 'dots' ? 'אחריה' : 'אחריו'), says.length > 1 ? `${says[says.length - 1]}. מה קורה ל${v === 'petal' ? 'עלים שמסביב' : 'קווים'}? כלל אחר לגמרי.` : `${OP[op].hint}`],
      explain: joined(plan === 'linked' ? [`${tells[0]}, גם בשורות וגם בעמודות`] : tells),
    }, (t) => t.on.length && (!t.in || t.in.length));
  });
}
OP.or.hint = 'דמיינו ששני הציורים הראשונים בכל שורה מצוירים על שקף. מה רואים כשמניחים אחד על השני?';
OP.and.hint = 'השוו את שני הציורים הראשונים בכל שורה. רק המשותף לשניהם שורד.';
OP.minus.hint = 'הציור השני בכל שורה עובד כמו מחק על הציור הראשון.';
OP.xor.hint = 'מה קורה לחלק שמופיע פעמיים באותה שורה? ומה קורה לחלק שמופיע רק פעם אחת?';

// ---- rw: six numbered steps -------------------------------------------------------------------------------------------------
function stripRule(r, key, rule) {
  const [noun, , fem] = NOUN[key];
  const size = CYCLE[key];
  if (rule === 'two' || rule === 'three') {
    const n = rule === 'two' ? 2 : 3;
    const pool = r.some({ o: OUTER, s: SMALL, f: FILLS, b: [1, 2, 3, 4] }[key], n);
    return { at: (t) => pool[t % n], pool, tell: `${noun} ${fem ? 'חוזרת' : 'חוזר'} כל ${n === 2 ? 'שני' : 'שלושה'} צעדים`, say: `${noun} ${fem ? 'חוזרת' : 'חוזר'} על ${fem ? 'עצמה' : 'עצמו'} כל ${n === 2 ? 'שני' : 'שלושה'} צעדים` };
  }
  const unit = size === 360 ? 45 : 1;
  const sign = r.pick([1, -1]);
  const start = size === 360 ? 90 * r.int(0, 3) : size ? r.int(0, 7) : null;
  const sums = (steps) => { const out = [start ?? 0]; steps.forEach((d) => out.push(out[out.length - 1] + d * unit)); return out; };
  const walk = (steps, say, step, tell = say) => {
    let list = sums(steps);
    if (!size) { const low = Math.min(...list); list = list.map((x) => x - low + 1); }
    return { at: (t) => (size ? mod(list[t], size) : list[t]), step, say, tell };
  };
  const move = size === 360 ? TURNS[key] : `${noun} מתקדם`;
  const go = size === 360 ? SPINS[key] : `${noun} זז`;
  const by = size === 360 ? (d) => turnBy(45 * d) : places;
  if (rule === 'step') {
    if (!size) return walk(Array(5).fill(sign), sign > 0 ? 'בכל צעד נוספת צורה אחת' : 'בכל צעד יורדת צורה אחת', 1);
    const d = (size === 360 ? r.pick([2, 2, 1, 3]) : r.int(1, 3)) * sign;
    return walk(Array(5).fill(d), `${move} ${by(d)} ${clock(d)} בכל צעד`, d * unit, moves(key, d * unit));
  }
  if (rule === 'zig') {
    if (!size) return walk([2, -1, 2, -1, 2].map((d) => d * sign), sign > 0 ? 'מספר הצורות עולה ב־2, יורד ב־1, וחוזר חלילה' : 'מספר הצורות יורד ב־2, עולה ב־1, וחוזר חלילה', 1);
    const [a, b] = r.pick([[3, 1], [2, 1], [3, 2]]);
    return walk([a, -b, a, -b, a].map((d) => d * sign), `${move} ${by(a)} ${clock(sign)}, אחר כך ${by(b)} בכיוון ההפוך, וחוזר חלילה`, unit, `${go} ${size === 360 ? `${45 * a} מעלות` : jump(a)} ${sun(sign)}, ואז ${size === 360 ? 45 * b : jump(b)} חזרה`);
  }
  return walk([1, 2, 3, 4, 5].map((d) => d * sign), `${move} ${clock(sign)}, ובכל צעד ${size === 360 ? 'בשמינית סיבוב' : 'במקום אחד'} יותר מבצעד הקודם`, unit, `${go} ${sun(sign)}, בכל פעם ${size === 360 ? '45 מעלות' : 'מקום אחד'} יותר`);
}
const STRIP_RULES = {
  cat: { 1: ['two', 'three'], 2: ['two', 'three'], 3: ['two', 'three'] },
  cycle: { 1: ['step'], 2: ['step'], 3: ['step', 'zig', 'grow', 'grow'] },
  n: { 1: ['step'], 2: ['step', 'zig'], 3: ['zig'] },
  b: { 1: ['two', 'three'], 2: ['three'], 3: ['three'] },
};
// every value that a period of 1 to 3, equal steps, growing steps or alternating steps puts after five values
function nextValues(key, v) {
  const size = CYCLE[key];
  const norm = (x) => (size ? mod(x, size) : x);
  const out = new Set([1, 2, 3].filter((n) => v.every((x, i) => i < n || x === v[i - n])).map((n) => v[5 - n]));
  if (!size && !TOP[key]) return out;
  const d = v.slice(1).map((x, i) => norm(x - v[i]));
  const dd = d.slice(1).map((x, i) => norm(x - d[i]));
  if (same(dd)) out.add(norm(v[4] + d[3] + dd[0]));
  if (d[0] === d[2] && d[1] === d[3]) out.add(norm(v[4] + d[0]));
  return out;
}
function strip(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const look = LOOK[r.pick([...MX, 'orbit', 'orbit'])];
    const active = r.some(look.keys, level === 1 ? 2 : 3);
    const rules = active.map((key) => { const rule = r.pick(STRIP_RULES[kindOf(key)][level]); return { key, rule, ...stripRule(r, key, rule) }; });
    if (!rules.some((x) => ['step', 'zig', 'grow'].includes(x.rule))) return null; // something has to move
    if (level === 3 && !rules.some((x) => ['zig', 'grow'].includes(x.rule))) return null;
    if (rules.filter((x) => x.rule === 'two').length > 1 || rules.filter((x) => x.rule === 'three').length > 1) return null; // no two in step
    const base = { ...look.base(r), ...Object.fromEntries(look.keys.filter((k) => !active.includes(k)).map((k) => [k, still(r, k)])) };
    const all = range(6).map((t) => clean({ ...base, ...Object.fromEntries(rules.map((x) => [x.key, x.at(t)])) }));
    if (all.some((c) => (c.n !== undefined && (c.n < 1 || c.n > MAX_COUNT)) || (c.k === 'orbit' && c.p === c.q) || !fits(c))) return null;
    const right = all[5];
    if (rules.some((x) => { const fit = nextValues(x.key, all.slice(0, 5).map((c) => c[x.key])); return fit.size !== 1 || !fit.has(right[x.key]); })) return null;
    const tint = r.pick(TINTS);
    const rank = { two: 0, three: 1, step: 2, zig: 3, grow: 4 };
    const order = rules.slice().sort((a, b) => rank[a.rule] - rank[b.rule]);
    return finish(r, ctx, 'gen-row', { k: 'strip', cells: [...all.slice(0, 5), '?'], tint }, right, slipsOf(order, right, all), tile(tint), {
      prompt: wording(ctx, ASK.rw),
      hints: [`פועלים כאן ${HOW_MANY[rules.length]} כללים במקביל. עקבו בכל פעם רק אחרי דבר אחד: ${listed(order.map((x) => NOUN[x.key][0]))}.`,
        `${order[order.length - 1].say}. עכשיו בדקו באותה דרך את ${listed(order.slice(0, -1).map((x) => NOUN[x.key][0])).replace(/^ ו/, '')}.`],
      explain: joined(order.map((x) => x.tell)),
    }, drawable);
  });
}

// ---- cp: a carpet ---------------------------------------------------------------------------------------------------------------
const FLIP_H = [1, 0, 3, 2]; // corner → the corner across a vertical mirror
const FLIP_V = [3, 2, 1, 0];
const other = { solid: 'stripes', stripes: 'solid' };
const W = 6;
function carpet(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const plan = level === 1 ? 'woven' : level === 2 ? r.pick(['woven3', 'mirror', 'mirror']) : r.pick(['swap', 'turn', 'turnSwap', 'woven4']);
    const built = plan.startsWith('woven') ? woven(r, plan, level) : mirrored(r, plan);
    if (!built) return null;
    const { cells, hole, slips, hints, explain } = built;
    const inHole = holeCells(hole);
    const piece = (list) => ({ w: 2, h: 2, cells: list });
    const tint = r.pick(TINTS);
    const figure = { k: 'carpet', w: W, h: cells.length / W, cells: cells.map((c, i) => (inHole.includes(i) ? '?' : c)), tint };
    return finish(r, ctx, 'gen-carpet', figure, piece(inHole.map((i) => cells[i])), slips, (p) => ({ k: 'piece', ...p, tint }),
      { prompt: wording(ctx, ASK.cp), hints, explain, optionLayout: '2x2' });
  });
}
// the same feature of the four cells of a piece, all at once; lists that change nothing are dropped
const slipsIn = (key, right, lists) => lists.filter((v) => v.some((x, i) => x !== right[i][key])).map((v) => (p) => ({ ...p, cells: p.cells.map((c, i) => ({ ...c, [key]: v[i] })) }));
const holeCells = ([x, y]) => [0, 1, 2, 3].map((n) => (y + (n >> 1)) * W + x + (n % 2));

// Two or three patterns woven together: each feature repeats along its own direction with its own period.
function woven(r, plan, level) {
  const H = 5;
  const m = plan === 'woven' ? r.pick(['shape', 'tri', 'fan']) : plan === 'woven3' ? r.pick(['shape', 'ring']) : r.pick(['tri', 'fan']);
  const hole = [r.int(1, 3), r.int(1, 2)];
  const lane = (key, values, ways) => {
    const [a, b] = r.pick(ways);
    const n = values.length;
    return { key, n, at: (i, j, off = 0) => values[mod(a * i + b * j + off, n)], a, b };
  };
  const straight = [[1, 0], [0, 1]];
  const slant = [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1]];
  const base = m === 'tri' || m === 'fan' ? { m } : { m: 'shape' };
  let lanes;
  if (m === 'tri' || m === 'fan') {
    const turns = plan === 'woven4' ? r.shuffle([0, 1, 2, 3]) : r.pick([[0, 1, 2, 3], [3, 2, 1, 0], [0, 2], [1, 3], [0, 1], [1, 2]]);
    const f = plan === 'woven4' ? r.pick([['solid', 'solid', 'stripes'], ['solid', 'stripes', 'white'], ['stripes', 'stripes', 'solid']]) : r.pick([['solid', 'stripes'], ['solid', 'white']]);
    lanes = [lane('r', turns, plan === 'woven4' ? slant : [...straight, [1, 1]]), lane('f', f, plan === 'woven4' ? slant : [...straight, [1, 1]])];
  } else {
    const n = level === 1 ? 2 : 3;
    lanes = [lane('s', r.some(SMALL, plan === 'woven' ? r.pick([2, 3]) : 3), plan === 'woven' ? [...straight, [1, 1]] : [[1, 1], [1, 2]]), lane('f', r.some(FILLS, n), plan === 'woven' ? straight : [[1, 1], [1, 2], ...straight])];
    if (m === 'ring') lanes.push(lane('ring', r.pick([[1, 0], [1, 0, 0], [1, 1, 0]]), [[1, 1], ...straight]));
  }
  const slope = ({ a, b, n }) => `${mod(a, n)},${mod(b, n)}`;
  // two patterns with one period and one direction would be one pattern
  if (lanes.some((x, i) => lanes.slice(i + 1).some((y) => x.n === y.n && (slope(x) === slope(y) || slope({ ...x, a: -x.a, b: -x.b }) === slope(y))))) return null;
  if (level > 1 && lanes.every((x) => slope(x).includes('0'))) return null;
  if (lanes.every((x) => !mod(x.a, x.n)) || lanes.every((x) => !mod(x.b, x.n))) return null; // nothing but plain rows, or plain columns
  const cells = range(W * H).map((c) => ({ ...base, ...Object.fromEntries(lanes.map((l) => [l.key, l.at(c % W, Math.floor(c / W))])) }));
  const list = holeCells(hole);
  // the pattern moved along, and (when it has only two values) a single cell that is wrong
  const slips = lanes.map((l) => {
    const moved = (off) => list.map((c) => l.at(c % W, Math.floor(c / W), off));
    return slipsIn(l.key, list.map((c) => cells[c]), [...range(l.n - 1).map((off) => moved(off + 1)), ...(l.n === 2 ? [0, 3].map((k) => moved(0).map((v, i) => (i === k ? moved(1)[i] : v))) : [])]);
  });
  const name = { s: 'הצורה', f: 'המילוי', ring: 'הטבעת', r: 'כיוון המשולש' };
  if (m === 'fan') name.r = 'כיוון רבע העיגול';
  const verb = { s: 'חוזרת', f: 'חוזר', ring: 'חוזרת', r: 'חוזר' };
  const say = (l, short) => {
    const [x, y] = [mod(l.a, l.n), mod(l.b, l.n)];
    const every = (k) => { const p = l.n / gcd(l.n, k); return p === 1 ? null : p === 2 ? 'כל שני צעדים' : p === 3 ? 'כל שלושה צעדים' : 'כל ארבעה צעדים'; };
    const ways = [every(x), every(y)];
    if (short) return `${name[l.key]} ${verb[l.key]} ${!y ? `${ways[0]} לרוחב` : !x ? `${ways[1]} לאורך` : ways[0] === ways[1] ? `${ways[0]} לרוחב ולאורך` : `${ways[0]} לרוחב ו${ways[1]} לאורך`}`;
    if (!y) return `${name[l.key]} ${verb[l.key]} ${every(x)} לאורך השורה ולא משתנה בירידה`;
    if (!x) return `${name[l.key]} ${verb[l.key]} ${every(y)} במורד העמודה ולא משתנה לרוחב`;
    return `${name[l.key]} ${verb[l.key]} ${every(x)} לרוחב${every(x) === every(y) ? ' וגם לאורך' : ` ו${every(y)} לאורך`}, באלכסון`;
  };
  return {
    cells, hole, slips,
    hints: [`בשטיח הזה ארוגות ${lanes.length === 2 ? 'שתי דוגמאות' : 'שלוש דוגמאות'} זו בתוך זו. עקבו לחוד אחרי ${listed(lanes.map((l) => name[l.key]))}.`, `${say(lanes[0])}. עכשיו מצאו באותה דרך את החזרה של ${listed(lanes.slice(1).map((l) => name[l.key])).replace(/^ ו/, '')}.`],
    explain: joined(lanes.map((l) => say(l, true))),
  };
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// A quilt with a mirror (or a half turn) in the middle; with `swap` full and striped trade places on the way.
function mirrored(r, plan) {
  const m = r.pick(['tri', 'fan']);
  const swap = plan === 'swap' || plan === 'turnSwap';
  const turn = plan.startsWith('turn');
  const cells = Array(W * W);
  const make = () => ({ m, r: r.int(0, 3), f: r.pick(['solid', 'stripes']) });
  const image = (c, corner, sw) => ({ ...c, r: corner[c.r], f: sw ? other[c.f] : c.f });
  const HALF = [2, 3, 0, 1];
  for (let j = 0; j < 3; j++) for (let i = 0; i < (turn ? W : 3); i++) {
    const c = make();
    cells[j * W + i] = c;
    if (turn) cells[(W - 1 - j) * W + W - 1 - i] = image(c, HALF, swap);
    else {
      cells[j * W + W - 1 - i] = image(c, FLIP_H, swap);
      cells[(W - 1 - j) * W + i] = image(c, FLIP_V, false);
      cells[(W - 1 - j) * W + W - 1 - i] = image(c, HALF, swap);
    }
  }
  const hole = turn ? [r.int(0, 4), r.pick([0, 1, 3, 4])] : [r.pick([0, 1, 3, 4]), r.pick([0, 1, 3, 4])];
  const list = holeCells(hole);
  const right = list.map((c) => cells[c]);
  if (new Set(right.map((c) => c.r)).size < 2 || new Set(right.map((c) => c.f)).size < 2) return null; // too plain to tell the mistakes apart
  const corner = turn ? HALF : r.pick([FLIP_H, FLIP_V]);
  const across = turn ? [3, 2, 1, 0] : corner === FLIP_H ? [1, 0, 3, 2] : [2, 3, 0, 1]; // the order of the other side
  const [one, two] = r.some([0, 1, 2, 3], 2);
  const slips = [
    // the shapes were not turned over, or stand in the order of the other side, or one of them is turned
    slipsIn('r', right, [right.map((c) => corner[c.r]), across.map((n) => right[n].r), right.map((c, i) => (i === one ? HALF[c.r] : c.r))]),
    // the fills of the other side (or in its order), or one wrong fill
    slipsIn('f', right, [swap ? right.map((c) => other[c.f]) : across.map((n) => right[n].f), right.map((c, i) => (i === two ? other[c.f] : c.f))]),
  ];
  const colours = swap ? ', ובדרך המלא והמפוספס מתחלפים' : '';
  const rule = turn ? `השטיח נראה אותו דבר אחרי חצי סיבוב${swap ? ', רק שהמלא והמפוספס מתחלפים' : ''}`
    : swap ? 'למטה תמונת מראה של למעלה, וגם ימין הוא תמונת מראה של שמאל, אבל שם המלא והמפוספס מתחלפים' : 'השטיח סימטרי פעמיים: ימין הוא תמונת מראה של שמאל, ולמטה תמונת מראה של למעלה';
  return {
    cells, hole, slips,
    hints: turn
      ? ['אין כאן מראה. נסו לסובב את הטלפון, או את הראש, ולהשוות את שני חצאי השטיח.', `כל משבצת מתאימה למשבצת שמולה, מעבר למרכז השטיח, אחרי חצי סיבוב${colours}.`]
      : ['דמיינו שהשטיח מקופל בדיוק באמצע. מה פוגש את מה?', `קפלו לרוחב ולאורך: כל משבצת היא תמונת מראה של המשבצת שמולה${swap ? ', אבל כשעוברים בין ימין לשמאל קורה משהו גם למילוי' : ', כולל הכיוון של הצורה'}.`],
    explain: `${rule}.`,
  };
}

// ---- the list ---------------------------------------------------------------------------------------------------------------------
export const SHAPES = {
  mx: (level, seed) => table(context('mx', level, seed), MX, 'gen-matrix'),
  mv: (level, seed) => table(context('mv', level, seed), ['orbit'], 'gen-movers'),
  xr: (level, seed) => overlay(context('xr', level, seed)),
  rw: (level, seed) => strip(context('rw', level, seed)),
  cp: (level, seed) => carpet(context('cp', level, seed)),
};
