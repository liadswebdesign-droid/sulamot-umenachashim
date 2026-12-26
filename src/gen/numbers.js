// Endless number riddles for adults. Every item is plain JSON in the CONTRACT.md shape (answerType 'number') with `figure`.
// In a figure '?' is the number to find and null is an empty place nobody asks about. Read from left to right.
//   ns  a series with a twist      nc  four circles, three numbers round a centre      np  a pyramid of bricks
//   na  chains of unknown arrows   ng  a small grid
// A riddle is drawn again whenever another simple rule fits everything shown and leads to another number.
import { context, draw, range, wording } from './rng.js';

const whole = Number.isInteger;
const digits = (x) => [...String(x)].map(Number);
const sum = (list) => list.reduce((a, b) => a + b, 0);

// What the player is asked. Every wording carries all that is needed to solve; everything reads from left to right.
const ASK = {
  ns: ['קראו משמאל לימין: איזה מספר בא עכשיו?', 'המספרים צועדים משמאל לימין. מי הבא בתור?', 'יש כאן היגיון, והוא זז משמאל לימין. איזה מספר ימשיך אותו?', 'הסדרה רצה משמאל לימין ונעצרה באמצע המשפט. איזה מספר היא רצתה להגיד?'],
  nc: ['בכל העיגולים פועל אותו כלל. איזה מספר חסר?', 'ארבעה עיגולים, כלל אחד. איזה מספר מסתתר מאחורי סימן השאלה?', 'כל העיגולים הוכנו לפי אותו מתכון. איזה מספר חסר באחרון?', 'שלושה עיגולים כבר גילו את הכלל, ורק הרביעי שומר סוד. איזה מספר חסר בו?'],
  np: ['כל לבנה נבנית באותה דרך משתי הלבנים שמתחתיה. איזה מספר חסר?', 'כל שתי לבנים שכנות קובעות את זו שיושבת עליהן, תמיד לפי אותו כלל. איזה מספר חסר?', 'הקבלן עבד לפי כלל אחד: משתי לבנים שכנות יוצאת הלבנה שמעליהן. איזה מספר חסר?'],
  sums: ['כל לבנה היא סכום שתי הלבנים שמתחתיה. מה מסתתר מאחורי סימן השאלה?', 'מחברים שתי לבנים שכנות ומקבלים את זו שמעליהן. מה יש בסימן השאלה?', 'הגשם מחק כמעט הכול, אבל הכלל נשאר: כל לבנה היא סכום השתיים שמתחתיה. מה יש בסימן השאלה?'],
  na: ['כל סוג חץ עושה תמיד אותה פעולה. מה מסתתר מאחורי סימן השאלה?', 'לכל סוג חץ יש פעולה קבועה, והוא לא מוכן לספר איזו. איזה מספר בא בסימן השאלה?', 'החצים עובדים בשקט: כל סוג עושה למספרים תמיד אותו דבר. מה יש בסימן השאלה?'],
  ng: ['בכל שורה פועל אותו כלל, משמאל לימין. איזה מספר חסר?', 'כל שורה היא תרגיל קטן, משמאל לימין, ותמיד אותו תרגיל. איזה מספר חסר?', 'משמאל לימין: שני מספרים נכנסים ואחד יוצא, בכל שורה לפי אותו כלל. איזה מספר חסר?'],
  magic: ['הסכום שווה בכל שורה, בכל עמודה ובשני האלכסונים. מה מסתתר מאחורי סימן השאלה?', 'ריבוע קסם: כל שורה, כל עמודה וכל אלכסון מסתכמים באותו מספר. מה יש בסימן השאלה?', 'שורה, עמודה או אלכסון, לא משנה מה תחברו: תמיד יוצא אותו סכום. מה יש בסימן השאלה?'],
};
function item({ code, level, seed }, type, figure, answer, prompt, hints, explain) {
  // a hint may not mention the answer, not even by chance
  if (hints.some((h) => (h.match(/\d+/g) || []).map(Number).includes(answer))) return null;
  return { id: `g:${code}:${level}:${seed}`, kind: 'series', type, level, prompt, figure, answerType: 'number', answer, hints, explain, origin: 'original' };
}

// ---- ns: a series -------------------------------------------------------------------------------------------------------------
const steps = (start, n, next) => { const t = [start]; while (t.length < n) t.push(next(t[t.length - 1], t.length - 1, t)); return t; };
const opSay = ([o, k]) => ({ '+': `מוסיפים ${k}`, '-': `מחסירים ${k}`, '*': `כופלים ב־${k}` })[o];
const doOp = (x, [o, k]) => (o === '+' ? x + k : o === '-' ? x - k : x * k);
const cycleOf = (r, ops, shown, start, name) => ({
  t: steps(start, shown + 1, (x, i) => doOp(x, ops[i % ops.length])),
  hints: [`הדרך ממספר למספר משתנה. חפשו ${name} פעולות שחוזרות לפי הסדר.`, `הצעד הראשון: ${opSay(ops[0])}. הצעד השני שונה לגמרי, ואחר כך הכול חוזר על עצמו.`],
  explain: (a) => `הפעולות חוזרות לפי הסדר: ${ops.map(opSay).join(', ')}; לכן המספר הבא הוא ${a}.`,
});
const FAMILIES = {
  grow(r) {
    const [a, d] = [r.int(1, 9), r.int(2, 6)];
    return { t: steps(r.int(1, 20), 7, (x, i) => x + a + d * i), hints: ['כתבו בין כל שני מספרים את ההפרש ביניהם.', `ההפרשים עצמם הם סדרה: ${a}, ${a + d}, ${a + 2 * d}, והלאה באותו קצב.`], explain: (x) => `ההפרש בין המספרים גדל בכל פעם ב־${d}, ולכן המספר הבא הוא ${x}.` };
  },
  zigzag(r) {
    const [a, b] = [r.int(5, 15), r.int(2, 9)];
    if (Math.abs(a - b) < 2) return null;
    const ops = r.chance(0.5) ? [['+', a], ['-', b]] : [['-', b], ['+', a]];
    return cycleOf(r, ops, 6, r.int(10, 40), 'שתי');
  },
  linear(r) {
    const [m, c] = r.pick([[2, r.int(1, 7)], [2, -r.int(1, 5)], [3, -r.int(1, 5)], [3, r.int(1, 4)]]);
    const how = `כופלים ב־${m} ו${c > 0 ? 'מוסיפים' : 'מחסירים'} ${Math.abs(c)}`;
    return { t: steps(r.int(2, 9), 6, (x) => m * x + c), hints: ['הסדרה גדלה מהר מדי בשביל חיבור בלבד. נסו כפל, ואז תיקון קטן.', `כל מספר הוא בערך פי ${m} מקודמו. בכמה זה לא מדויק?`], explain: (x) => `בכל צעד ${how}, ולכן המספר הבא הוא ${x}.` };
  },
  weave(r) {
    const [a, b] = [r.int(2, 9), r.pick([1, -1]) * r.int(2, 7)];
    const [x, y] = [r.int(1, 20), r.int(25, 50)];
    if (a === b) return null;
    const say = (k) => (k > 0 ? `עולה ב־${k}` : `יורדת ב־${-k}`);
    return { t: range(8).map((i) => (i % 2 ? y + b * ((i - 1) / 2) : x + a * (i / 2))), hints: ['אולי זו לא סדרה אחת. נסו לדלג על כל מספר שני.', `המספרים במקומות האי-זוגיים הם סדרה אחת, ש${say(a)} בכל פעם. ומה עם השאר?`], explain: (v) => `שתי סדרות שזורות זו בזו: אחת ${say(a)} והשנייה ${say(b)}, ולכן המספר הבא הוא ${v}.` };
  },
  fib(r) {
    return { t: steps(r.int(1, 9), 7, (x, i, t) => (i ? t[i - 1] + x : r.int(2, 12))), hints: ['כל מספר צריך יותר מקודם אחד.', 'הסתכלו על שלישיות של מספרים שכנים: מה הקשר בין השלישי לשני שלפניו?'], explain: (x) => `כל מספר הוא סכום שני המספרים שלפניו, ולכן המספר הבא הוא ${x}.` };
  },
  squareSteps(r) {
    const from = r.int(1, 3);
    const s = r.pick([1, 1, -1]);
    const start = s > 0 ? r.int(1, 30) : r.int(200, 300);
    return { t: steps(start, 7, (x, i) => x + s * (from + i) ** 2), hints: ['ההפרשים בין המספרים מוכרים מלוח הכפל.', `ההפרש הראשון הוא ${from} כפול ${from}, והשני ${from + 1} כפול ${from + 1}.`], explain: (x) => `ההפרשים הם מספרים בריבוע, ${from ** 2}, ${(from + 1) ** 2}, ${(from + 2) ** 2} והלאה, ולכן המספר הבא הוא ${x}.` };
  },
  primeSteps(r) {
    const P = [2, 3, 5, 7, 11, 13, 17, 19, 23];
    const from = r.int(0, 2);
    const s = r.pick([1, 1, -1]);
    return { t: steps(s > 0 ? r.int(1, 40) : r.int(90, 140), 7, (x, i) => x + s * P[from + i]), hints: ['כתבו את ההפרשים. הם גדלים, אבל לא בקצב קבוע.', 'מה משותף לכל ההפרשים? נסו לחלק אותם במשהו.'], explain: (x) => `ההפרשים הם המספרים הראשוניים לפי הסדר, ${P.slice(from, from + 4).join(', ')} והלאה, ולכן המספר הבא הוא ${x}.` };
  },
  timesMinus(r) {
    const ops = r.shuffle([['*', r.pick([2, 2, 3])], [r.pick(['+', '-']), r.int(2, 9)]]);
    return cycleOf(r, ops, 7, r.int(3, 12), 'שתי');
  },
  threeOps(r) {
    return cycleOf(r, r.shuffle([['*', 2], ['+', r.int(2, 9)], ['-', r.int(2, 9)]]), 7, r.int(3, 14), 'שלוש');
  },
  weaveDouble(r) {
    const [x, y, m] = [r.int(1, 6), r.int(15, 60), r.pick([2, 2, 3])];
    const b = r.pick([1, -1]) * r.int(2, 5);
    const first = r.chance(0.5);
    const [p, q] = [(i) => x * m ** i, (i) => y + b * i];
    return { t: range(9).map((i) => ((i % 2 === 0) === first ? p : q)(Math.floor(i / 2))), hints: ['שני סיפורים מסופרים כאן לסירוגין.', `באחת משתי הסדרות כל מספר גדול פי ${m} מקודמו. השנייה רגועה בהרבה.`], explain: (v) => `שתי סדרות שזורות: באחת כופלים ב־${m} ובשנייה ${b > 0 ? 'מוסיפים' : 'מחסירים'} ${Math.abs(b)}, ולכן המספר הבא הוא ${v}.` };
  },
  fibPlus(r) {
    const k = r.pick([1, 2, 3, -1, -2]);
    return { t: steps(r.int(2, 8), 7, (x, i, t) => (i ? t[i - 1] + x + k : r.int(3, 9))), hints: ['חברו שני מספרים שכנים והשוו למספר שבא אחריהם.', 'סכום של שני שכנים כמעט מגיע למספר הבא, ותמיד מפספס באותה מידה.'], explain: (x) => `כל מספר הוא סכום שני קודמיו ${k > 0 ? 'ועוד' : 'פחות'} ${Math.abs(k)}, ולכן המספר הבא הוא ${x}.` };
  },
  digitSum(r) {
    return { t: steps(r.int(11, 79), 7, (x) => x + sum(digits(x))), hints: ['התוספת בכל צעד מסתתרת בתוך המספר עצמו.', 'פרקו כל מספר לספרות שלו לפני שאתם ממשיכים.'], explain: (x) => `לכל מספר מוסיפים את סכום הספרות שלו, ולכן המספר הבא הוא ${x}.` };
  },
  trib(r) {
    const s = [r.int(1, 9), r.int(1, 9), r.int(2, 12)];
    return { t: steps(s[0], 8, (x, i, t) => (i < 2 ? s[i + 1] : x + t[i - 1] + t[i - 2])), hints: ['כל מספר נשען על כמה מהמספרים שלפניו.', 'שניים לא מספיקים. כמה מספרים צריך לחבר כדי להגיע לבא בתור?'], explain: (x) => `כל מספר הוא סכום שלושת המספרים שלפניו, ולכן המספר הבא הוא ${x}.` };
  },
  factor(r) {
    const [c, m] = [r.pick([1, -1]) * r.int(1, 9), r.pick([1, 1, 2])];
    return { t: steps(r.int(2, 12), 6, (x, i) => x * (i + m) + c), hints: ['הקצב עצמו מאיץ: בכל צעד כופלים במשהו אחר.', `הצעד הראשון כופל ב־${m}, השני ב־${m + 1}, ובכל צעד יש גם תיקון קטן וקבוע.`], explain: (x) => `כופלים ב־${m}, ב־${m + 1}, ב־${m + 2} והלאה, ובכל פעם ${c > 0 ? 'מוסיפים' : 'מחסירים'} ${Math.abs(c)}, ולכן המספר הבא הוא ${x}.` };
  },
  digitProduct(r) {
    const t = steps(r.int(12, 89), 7, (x) => x + digits(x).reduce((a, b) => a * b, 1));
    if (t.slice(0, 6).some((x) => String(x).includes('0')) || digits(t[0]).includes(1)) return null;
    return { t, hints: ['התוספת בכל צעד מסתתרת בתוך המספר עצמו.', 'הספרות של כל מספר עובדות יחד, ולא בחיבור.'], explain: (x) => `לכל מספר מוסיפים את מכפלת הספרות שלו, ולכן המספר הבא הוא ${x}.` };
  },
  digitSquares(r) {
    const t = steps(r.int(12, 99), 6, (x) => sum(digits(x).map((d) => d * d)));
    if (t.includes(1) || t.includes(0) || t[5] < 10) return null;
    return { t, hints: ['המספרים קופצים למעלה ולמטה, אז זה לא חיבור רגיל. הסתכלו על הספרות.', 'כל ספרה פועלת לבד על עצמה, ואז מחברים.'], explain: (x) => `מעלים כל ספרה בריבוע ומחברים, ולכן המספר הבא הוא ${x}.` };
  },
  twoBack(r) {
    const [p, q, say] = r.pick([[1, 2, 'קודמו ועוד פעמיים המספר שלפני קודמו'], [2, 1, 'פעמיים קודמו ועוד המספר שלפני קודמו'], [1, 3, 'קודמו ועוד שלוש פעמים המספר שלפני קודמו']]);
    const second = r.int(2, 15);
    return { t: steps(r.int(1, 12), 7, (x, i, t) => (i ? p * x + q * t[i - 1] : second)), hints: ['כל מספר נבנה משני קודמיו, אבל הם לא שווים בכוחם.', 'אחד משני הקודמים נספר יותר מפעם אחת. איזה מהם?'], explain: (x) => `כל מספר הוא ${say}, ולכן המספר הבא הוא ${x}.` };
  },
  doubleGrow(r) {
    const [s, a, g, m] = [r.pick([1, 1, -1]), r.int(1, 9), r.int(1, 3), r.pick([2, 2, 3])];
    return { t: steps(r.int(3, 20), 8, (x, i) => (i % 2 ? x + s * (a + (g * (i - 1)) / 2) : x * m)), hints: ['יש כאן שני סוגי צעדים, לסירוגין.', 'צעד אחד תמיד כופל באותו מספר. הצעד השני משתנה קצת בכל פעם שהוא חוזר.'], explain: (x) => `לסירוגין: כופלים ב־${m}, ואז ${s > 0 ? 'מוסיפים' : 'מחסירים'} ${a}, אחר כך ${a + g}, אחר כך ${a + 2 * g}, ולכן המספר הבא הוא ${x}.` };
  },
  zigGrow(r) {
    const [a, g, b] = [r.int(5, 20), r.int(2, 7), r.int(2, 12)];
    const s = r.pick([1, 1, -1]);
    return { t: steps(s > 0 ? r.int(8, 45) : r.int(90, 160), 8, (x, i) => x + s * (i % 2 ? -b : a + (g * i) / 2)), hints: ['שני סוגי צעדים מתחלפים כאן, ואחד מהם לא נשאר אותו דבר.', `כל צעד שני הוא ${s > 0 ? 'ירידה' : 'עלייה'} של ${b}. עקבו רק אחרי הצעדים האחרים.`], explain: (x) => `${s > 0 ? 'עולים' : 'יורדים'} ב־${a}, ב־${a + g}, ב־${a + 2 * g} והלאה, ובין לבין ${s > 0 ? 'יורדים' : 'עולים'} תמיד ב־${b}, ולכן המספר הבא הוא ${x}.` };
  },
  weaveGrow(r) {
    const [x, e] = [r.int(3, 60), r.pick([1, -1]) * r.int(2, 9)];
    const [y, a, g] = [r.int(3, 60), r.int(2, 9), r.int(2, 6)];
    return { t: range(10).map((i) => { const n = Math.floor(i / 2); return i % 2 ? y + a * n + (g * n * (n - 1)) / 2 : x + e * n; }), hints: ['שתי סדרות שזורות כאן, וכל אחת מתקדמת בקצב משלה.', `קפצו מעל כל מספר שני. סדרה אחת ${e > 0 ? 'עולה' : 'יורדת'} תמיד ב־${Math.abs(e)}, ובשנייה גם ההפרשים משתנים.`], explain: (v) => `שתי סדרות שזורות: אחת ${e > 0 ? 'עולה' : 'יורדת'} ב־${Math.abs(e)}, ובשנייה ההפרשים גדלים: ${a}, ${a + g}, ${a + 2 * g} ואז ${a + 3 * g}, ולכן המספר הבא הוא ${v}.` };
  },
  sumSteps(r) {
    const d = [r.int(1, 8), r.int(3, 11)];
    while (d.length < 7) d.push(d[d.length - 1] + d[d.length - 2]);
    return { t: steps(r.int(1, 50), 8, (x, i) => x + d[i]), hints: ['כתבו את ההפרשים. גם הם סדרה, ולא פשוטה.', 'כל הפרש נבנה משני ההפרשים שלפניו.'], explain: (x) => `ההפרשים ${d.slice(0, 5).join(', ')} הם סדרה שבה כל מספר הוא סכום שני קודמיו, ולכן המספר הבא הוא ${x}.` };
  },
};
const SERIES = {
  1: [['grow', 'zigzag', 'linear', 'weave', 'fib'], 250],
  2: [['squareSteps', 'primeSteps', 'timesMinus', 'threeOps', 'weaveDouble', 'fibPlus', 'digitSum'], 600],
  // the two digit families have few members, so they come up half as often
  3: [['digitProduct', 'digitSquares', ...['trib', 'factor', 'twoBack', 'doubleGrow', 'zigGrow', 'weaveGrow', 'sumSteps'].flatMap((n) => [n, n])], 1500],
};
// What the usual suspects say comes next.
function rivals(t) {
  const n = t.length;
  const out = [];
  const line = (s, back = 1) => {
    const m = s.length;
    const d = s[1] - s[0];
    if (s.every((x, i) => !i || x - s[i - 1] === d)) out.push(s[m - 1] + d * back);
    if (m > 2 && s[0] && s.every((x, i) => !i || x * s[0] === s[i - 1] * s[1])) out.push((s[m - 1] * s[1]) / s[0]);
  };
  line(t);
  const d = t.slice(1).map((x, i) => x - t[i]);
  if (d.every((x, i) => i < 2 || x - d[i - 1] === d[1] - d[0])) out.push(t[n - 1] + d[n - 2] + d[1] - d[0]);
  const dd = d.slice(1).map((x, i) => x - d[i]);
  if (dd.length > 3 && dd.every((x, i) => i < 2 || x - dd[i - 1] === dd[1] - dd[0])) out.push(t[n - 1] + d[n - 2] + dd[dd.length - 1] + dd[1] - dd[0]);
  if (d[0] && t.every((x, i) => i < 2 || (x - t[1]) * d[0] === (t[i - 1] - t[0]) * d[1])) out.push(t[1] + ((t[n - 1] - t[0]) * d[1]) / d[0]);
  if (t.every((x, i) => i < 2 || x === t[i - 1] + t[i - 2])) out.push(t[n - 1] + t[n - 2]);
  const [mine, rest] = [t.filter((_, i) => i % 2 === n % 2), t.filter((_, i) => i % 2 !== n % 2)];
  const [before, count] = [out.length, () => out.length];
  line(rest);
  if (count() > before) { out.length = before; line(mine); }
  return out;
}
function series(ctx) {
  const [names, cap] = SERIES[ctx.level];
  return draw(ctx, (r) => {
    const F = FAMILIES[r.pick(names)](r);
    if (!F) return null;
    const { t } = F;
    const answer = t[t.length - 1];
    const shown = t.slice(0, -1);
    if (t.some((x) => !whole(x) || x < 1 || x > cap) || new Set(t).size < t.length) return null;
    if (rivals(shown).some((x) => x !== answer)) return null;
    return item(ctx, 'gen-series', { k: 'series', cells: [...shown, '?'] }, answer, wording(ctx, ASK.ns), F.hints, F.explain(answer));
  });
}

// ---- nc, ng: one hidden formula, three full examples ----------------------------------------------------------------------
const OPS = [(a, b) => a + b, (a, b) => a - b, (a, b) => a * b, (a, b) => (b && a % b === 0 ? a / b : NaN)];
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
// (x ∘ y) ∘ z and x ∘ (y ∘ z) over three numbers
const THREE = ORDERS.flatMap(([x, y, z]) => OPS.flatMap((f) => OPS.flatMap((g) => [(v) => g(f(v[x], v[y]), v[z]), (v) => f(v[x], g(v[y], v[z]))])));
const TWO = [
  (v) => Math.abs(v[0] - v[1]),
  ...[-3, -2, -1, 1, 2, 3].flatMap((p) => [-3, -2, -1, 0, 1, 2, 3].map((q) => (v) => p * v[0] + q * v[1])),
  ...[1, 2, 3].map((q) => (v) => q * v[1]),
  (v) => v[0] * v[1], (v) => v[0] * v[1] + v[0], (v) => v[0] * v[1] + v[1], (v) => v[0] * v[1] - v[0], (v) => v[0] * v[1] - v[1], (v) => v[0] * v[1] - v[0] - v[1], (v) => v[0] * v[1] + v[0] + v[1], (v) => v[0] * v[1] + v[0] - v[1], (v) => v[0] * v[1] - v[0] + v[1],
  (v) => v[0] ** 2 + v[1], (v) => v[0] ** 2 - v[1], (v) => v[1] ** 2 + v[0], (v) => v[1] ** 2 - v[0], (v) => v[0] ** 2 + v[1] ** 2, (v) => v[0] ** 2 - v[1] ** 2, (v) => OPS[3](v[0], v[1]), (v) => OPS[3](v[1], v[0]),
];
// Every number that a formula of the list (as it is, doubled, or with a small constant) puts at place `at` of the last row.
function formulaAnswers(formulas, rows, at) {
  const full = rows.slice(0, -1);
  const last = rows[rows.length - 1];
  const out = new Set();
  for (const f of formulas) {
    const got = full.map((v) => f(v));
    if (got.some((x) => !whole(x))) continue;
    const c = full[0][full[0].length - 1] - got[0];
    const fits = [];
    if (Math.abs(c) <= 9 && full.every((v, i) => got[i] + c === v[v.length - 1])) fits.push((x) => x + c);
    if (full.every((v, i) => got[i] * 2 === v[v.length - 1])) fits.push((x) => x * 2);
    for (const g of fits) {
      if (at === last.length - 1) out.add(g(f(last)));
      else for (let x = 1; x <= 60; x++) { const v = last.map((y, i) => (i === at ? x : y)); if (g(f(v)) === last[last.length - 1]) out.add(x); }
    }
  }
  return out;
}
// a number that stays the same in all full examples hides what it does
const idle = (rows) => rows[0].some((x, j) => rows[1][j] === x && rows[2][j] === x);
const TOP_LEFT_RIGHT = ['העליון', 'השמאלי', 'הימני'];
const CIRCLES = {
  1: [
    [(a, b, c) => a + b - c, 'מחברים את העליון והשמאלי ומחסירים את הימני'],
    [(a, b, c) => b + c - a, 'מחברים את השמאלי והימני ומחסירים את העליון'],
    [(a, b, c, k) => a + b + c + k, (k) => `מחברים את שלושת המספרים ומוסיפים ${k}`],
    [(a, b, c, k) => a + b + c - k, (k) => `מחברים את שלושת המספרים ומחסירים ${k}`],
  ],
  2: [
    [(a, b, c) => a * b - c, 'כופלים את העליון בשמאלי ומחסירים את הימני'],
    [(a, b, c) => b * c + a, 'כופלים את השמאלי בימני ומוסיפים את העליון'],
    [(a, b, c) => b * c - a, 'כופלים את השמאלי בימני ומחסירים את העליון'],
    [(a, b, c) => (a - b) * c, 'מחסירים את השמאלי מהעליון וכופלים בימני'],
    [(a, b, c) => (b + c) * a, 'מחברים את השמאלי והימני וכופלים בעליון'],
    [(a, b, c) => (a + b + c) * 2, 'מחברים את שלושת המספרים ומכפילים ב־2'],
  ],
  3: [
    [(a, b, c) => a * b - c, 'כופלים את העליון בשמאלי ומחסירים את הימני'],
    [(a, b, c) => b * c + a, 'כופלים את השמאלי בימני ומוסיפים את העליון'],
    [(a, b, c) => (b + c) * a, 'מחברים את השמאלי והימני וכופלים בעליון'],
    [(a, b, c) => (a - b) * c, 'מחסירים את השמאלי מהעליון וכופלים בימני'],
    [(a, b, c) => (a * b) / c, 'כופלים את העליון בשמאלי ומחלקים בימני'],
    [(a, b, c) => (a + b) / c, 'מחברים את העליון והשמאלי ומחלקים בימני'],
    [(a, b, c, k) => b * c + a + k, (k) => `כופלים את השמאלי בימני, מוסיפים את העליון ועוד ${k}`],
    [(a, b, c, k) => a * b - c - k, (k) => `כופלים את העליון בשמאלי, מחסירים את הימני וגם ${k}`],
  ],
};
const HOW = [[/כופלים|מכפילים/, 'כפל'], [/מחלקים/, 'חילוק'], [/מחברים|מוסיפים/, 'חיבור'], [/מחסירים/, 'חיסור']];
const toolsOf = (say) => { const l = HOW.filter(([re]) => re.test(say)).map(([, n]) => n); return l.length > 1 ? `${l.slice(0, -1).join(', ')} ו${l[l.length - 1]}` : l[0]; };
function circles(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const [f, text] = r.pick(CIRCLES[level]);
    const k = r.int(1, 6);
    const say = typeof text === 'string' ? text : text(k);
    const top = level === 1 ? 15 : 9;
    const rows = range(4).map(() => { const v = [r.int(level === 1 ? 2 : 2, say.includes('מחלקים') ? 24 : top), r.int(2, top), r.int(2, top)]; return [...v, f(...v, k)]; });
    if (rows.some((v) => !whole(v[3]) || v[3] < 1 || v[3] > 99 || new Set(v.slice(0, 3)).size < 3) || new Set(rows.map((v) => v[3])).size < 4 || idle(rows)) return null;
    const at = level === 3 ? r.int(0, 2) : 3;
    const answer = rows[3][at];
    const fits = formulaAnswers(THREE, rows, at);
    if (fits.size !== 1 || !fits.has(answer)) return null;
    const back = at < 3 ? ` כאן חסר דווקא המספר ${TOP_LEFT_RIGHT[at]}, אז לכו מהמרכז אחורה.` : '';
    return item(ctx, 'gen-circles', { k: 'discs', discs: rows.map((v, i) => (i === 3 ? v.map((x, j) => (j === at ? '?' : x)) : v)) }, answer, wording(ctx, ASK.nc),
      [`המספר שבמרכז נולד משלושת המספרים שסביבו. ${at < 3 ? 'מצאו קודם את הכלל בעיגולים המלאים.' : 'התחילו מהעיגול עם המספרים הקטנים ביותר.'}`, `צריך כאן ${toolsOf(say)}.${back}`],
      `${say}, והתוצאה במרכז; לכן המספר החסר הוא ${answer}.`);
  });
}

const GRID = {
  1: [
    [(a, b, k) => a + b + k, (k) => `הראשון ועוד השני ועוד ${k}`], [(a, b, k) => a + b - k, (k) => `הראשון ועוד השני פחות ${k}`],
    [(a, b, k) => a - b + k, (k) => `הראשון פחות השני ועוד ${k}`], [(a, b) => 2 * a + b, () => 'פעמיים הראשון ועוד השני', 'חיבור פשוט לא מספיק: אחד משני המספרים נספר יותר מפעם אחת.'],
  ],
  2: [
    [(a, b, k) => a * b + k, (k) => `הראשון כפול השני ועוד ${k}`], [(a, b, k) => a * b - k, (k) => `הראשון כפול השני פחות ${k}`],
    [(a, b) => 3 * a - b, () => 'שלוש פעמים הראשון פחות השני'], [(a, b) => (a + b) * 2, () => 'סכום השניים כפול 2'], [(a, b) => a + 3 * b, () => 'הראשון ועוד שלוש פעמים השני'],
  ],
  3: [
    [(a, b) => a * b + a, () => 'הראשון כפול השני, ועוד פעם הראשון'], [(a, b) => a * b - a - b, () => 'המכפלה של השניים פחות הסכום שלהם'], [(a, b) => a * a - b, () => 'הראשון כפול עצמו, פחות השני'],
    [(a, b) => b * b + a, () => 'השני כפול עצמו, ועוד הראשון'], [(a, b) => a * b + a + b, () => 'המכפלה של השניים ועוד הסכום שלהם'],
  ],
};
const GRID_HINT = {
  1: 'חיבור או חיסור כמעט מספיקים. תמיד חסר אותו דבר קטן.', 2: 'כפל נמצא כאן, אבל הוא לא לבד.', 3: 'אחד המספרים בשורה, או שניהם, משתתפים יותר מפעם אחת.',
};
function formulaGrid(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const [f, text, hint = GRID_HINT[level]] = r.pick(GRID[level]);
    const k = r.int(1, 6);
    const top = level === 1 ? 20 : 10;
    const rows = range(4).map(() => { const v = [r.int(2, top), r.int(2, top)]; return [...v, f(...v, k)]; });
    if (rows.some((v) => v[2] < 1 || v[2] > 150 || v[0] === v[1]) || new Set(rows.map((v) => v[2])).size < 4 || new Set(rows.map((v) => v[0])).size < 4 || idle(rows)) return null;
    const at = level === 3 && r.chance(0.5) ? r.int(0, 1) : 2;
    const answer = rows[3][at];
    const fits = formulaAnswers(TWO, rows, at);
    if (fits.size !== 1 || !fits.has(answer)) return null;
    return item(ctx, 'gen-grid', { k: 'grid', rows: rows.map((v, i) => (i === 3 ? v.map((x, j) => (j === at ? '?' : x)) : v)) }, answer, wording(ctx, ASK.ng),
      ['בכל שורה, המספר הימני נולד משני המספרים שלשמאלו.', hint + (at < 2 ? ' את השורה האחרונה פותרים מהסוף להתחלה.' : '')],
      `הכלל בכל שורה: ${text(k)} שווה לשלישי, ולכן המספר החסר הוא ${answer}.`);
  });
}

// ---- clues that need arithmetic with unknowns: a magic square and a pyramid of sums -----------------------------------
// Fills in everything that follows from single lines (`lines` = lists of places; `fill(values)` gives the one missing value).
function chain(values, lines, fill) {
  const v = values.slice();
  const order = [];
  for (let moved = true; moved;) {
    moved = false;
    for (const l of lines) {
      const gaps = l.filter((c) => v[c] === null);
      if (gaps.length !== 1) continue;
      v[gaps[0]] = fill(l, v);
      order.push(gaps[0]);
      moved = true;
    }
  }
  return order;
}
const MAGIC_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function magic(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const [e, u, v] = [r.int(8, 30), r.int(-9, 9), r.int(-9, 9)];
    const full = [e + u, e - u - v, e + v, e - u + v, e, e + u - v, e - v, e + u + v, e - u];
    if (full.some((x) => x < 1) || new Set(full).size < 9) return null;
    const total = 3 * e;
    let clues;
    const side = r.pick([[0, 1, 2], [6, 7, 8], [0, 3, 6], [2, 5, 8]]);
    if (level === 2) clues = [...side, r.pick(range(9).filter((c) => c !== 4 && !side.includes(c)))];
    else {
      const [a, b] = r.some([0, 1, 2, 3, 5, 6, 7, 8], 2);
      if (a + b === 8) return null;
      clues = r.chance(0.5) ? [4, a, b] : [a, 8 - a, b];
    }
    const shown = full.map((x, c) => (clues.includes(c) ? x : null));
    // level 3 always gives the centre or lets it be found halfway between two opposite numbers; from there on it is a chain
    const start = shown.map((x, c) => (c === 4 && level === 3 ? e : x));
    const order = chain(start, MAGIC_LINES, (l, w) => total - sum(l.map((c) => w[c] || 0)));
    const asks = order.filter((c, i) => i >= 1 && c !== 4);
    if (order.length + start.filter((x) => x !== null).length < 9 || !asks.length) return null;
    const ask = r.pick(asks);
    const answer = full[ask];
    const rows = range(3).map((i) => range(3).map((j) => (3 * i + j === ask ? '?' : shown[3 * i + j])));
    const middle = clues.includes(4);
    const hints = level === 2
      ? ['יש שורה או עמודה אחת מלאה. היא מגלה את הסכום של כולן.', 'עכשיו חפשו קו שחסר בו רק מספר אחד, ומלאו משבצת אחרי משבצת.']
      : [middle ? 'בריבוע כזה המספר שבמרכז קשור לסכום של כל קו. כמה פעמים הוא נכנס בו?' : 'שני מספרים כאן יושבים בדיוק זה מול זה. מה שביניהם נמצא באמצע, בכל מובן.', `הסכום בכל קו הוא פי שלושה מהמספר שבמרכז.${middle ? '' : ' המרכז עצמו הוא הממוצע של שני מספרים שיושבים זה מול זה.'}`];
    return item(ctx, 'gen-magic', { k: 'grid', rows }, answer, wording(ctx, ASK.magic), hints,
      `הסכום בכל קו הוא ${total}${level === 3 ? `, פי שלושה מהמספר ${e} שבמרכז` : ', כמו בקו המלא'}, ומשלימים קו אחרי קו עד ${answer}.`);
  });
}
const grid = (ctx) => (ctx.level > 1 && ctx.s % 2 ? magic(ctx) : formulaGrid(ctx));

// ---- np: a pyramid; brick numbers from the top: 0 / 1 2 / 3 4 5 / 6 7 8 9 ------------------------------------------
const BRICKS = [[1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [8, 9]]; // the two bricks under brick 0…5
const TRIPLES = BRICKS.map(([a, b], top) => [a, b, top]);
const build = (bottom, f) => { const v = [...Array(6).fill(0), ...bottom]; for (let i = 5; i >= 0; i--) v[i] = f(v[BRICKS[i][0]], v[BRICKS[i][1]]); return v; };
const layers = (v) => [v.slice(0, 1), v.slice(1, 3), v.slice(3, 6), v.slice(6)];
const BRICK_RULES = {
  1: [[(a, b, k) => a + b + k, (k) => `סכום שתי הלבנים שמתחתיה ועוד ${k}`], [(a, b, k) => a + b - k, (k) => `סכום שתי הלבנים שמתחתיה פחות ${k}`], [(a, b) => Math.abs(a - b), () => 'ההפרש בין שתי הלבנים שמתחתיה']],
  2: [[(a, b) => 2 * a + b, () => 'פעמיים הלבנה השמאלית שמתחתיה ועוד הימנית'], [(a, b) => a + 2 * b, () => 'הלבנה השמאלית שמתחתיה ועוד פעמיים הימנית'], [(a, b, k) => a + b - k, (k) => `סכום שתי הלבנים שמתחתיה פחות ${k}`], [(a, b, k) => a + b + k, (k) => `סכום שתי הלבנים שמתחתיה ועוד ${k}`]],
};
const PAIR_RULES = [...TWO, (v) => Math.max(v[0], v[1]), (v) => Math.min(v[0], v[1])];
function hiddenPyramid(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const [f, text] = r.pick(BRICK_RULES[level]);
    const k = r.int(1, level === 1 ? 3 : 6);
    const difference = text(k).startsWith('ההפרש');
    const v = build(range(4).map(() => (difference ? r.int(1, 60) : r.int(1, level === 1 ? 15 : 9))), (a, b) => f(a, b, k));
    if (v.some((x) => x < 1 || x > 250) || new Set(v.slice(6)).size < 4) return null;
    const ask = level === 1 ? r.int(0, difference ? 0 : 2) : r.int(3, 9);
    const answer = v[ask];
    // every rule that fits the full triples must agree on the missing brick
    const full = TRIPLES.filter((t) => !t.includes(ask)).map((t) => t.map((c) => v[c]));
    const open = TRIPLES.filter((t) => t.includes(ask));
    if (full.length < 3) return null;
    const fits = new Set();
    for (const g of PAIR_RULES) {
      const c = full[0][2] - g(full[0]);
      if (!whole(c) || Math.abs(c) > 9 || full.some((t) => g(t) + c !== t[2])) continue;
      for (let x = 1; x <= 400; x++) if (open.every((t) => { const w = t.map((b) => (b === ask ? x : v[b])); return g(w) + c === w[2]; })) fits.add(x);
    }
    if (fits.size !== 1 || !fits.has(answer)) return null;
    const down = ask > 5;
    return item(ctx, 'gen-pyramid', { k: 'pyramid', rows: layers(v.map((x, c) => (c === ask ? '?' : x))) }, answer, wording(ctx, ASK.np),
      [`חפשו שלוש לבנים מלאות שנוגעות זו בזו, ובדקו איך שתי התחתונות הופכות לעליונה.`, difference ? 'המספרים קטנים ככל שעולים. איזו פעולה עושה את זה?' : level === 1 ? 'חיבור כמעט עובד. בכמה הוא מפספס, תמיד?' : `${/פעמיים/.test(text(k)) ? 'שתי הלבנים התחתונות לא שוות בכוחן.' : 'חיבור כמעט עובד, עם תיקון קבוע.'}${down ? ' כשהכלל ברור, לכו איתו למטה.' : ''}`],
      `כל לבנה היא ${text(k)}, ולכן המספר החסר הוא ${answer}.`);
  });
}
// Sums only, four numbers given. Level 2: one step leads to the next. Level 3: no single step is possible, an unknown is needed.
const SHARE = range(10).map((c) => range(4).map((b) => build(range(4).map((i) => (i === b ? 1 : 0)), (x, y) => x + y)[c])); // how often each bottom brick is counted in brick c
const det = (m) => (m.length === 1 ? m[0][0] : sum(m[0].map((x, i) => (i % 2 ? -1 : 1) * x * det(m.slice(1).map((row) => row.filter((_, j) => j !== i))))));
function sumPyramid(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const v = build(range(4).map(() => r.int(1, 15)), (a, b) => a + b);
    if (new Set(v.slice(6)).size < 4) return null;
    const clues = r.some(range(10), 4);
    if (!det(clues.map((c) => SHARE[c]))) return null;
    const shown = v.map((x, c) => (clues.includes(c) ? x : null));
    const order = chain(shown, TRIPLES, (l, w) => (w[l[2]] === null ? w[l[0]] + w[l[1]] : w[l[2]] - (w[l[0]] ?? w[l[1]])));
    const asks = level === 2 ? order.slice(2) : range(10).filter((c) => !clues.includes(c) && !order.includes(c));
    if (level === 3 && order.length > 2) return null;
    if (!asks.length) return null;
    const ask = r.pick(asks);
    const answer = v[ask];
    const hints = level === 2
      ? ['התחילו ממקום שבו מופיעים שניים מתוך שלושה מספרים שנוגעים זה בזה.', 'לא תמיד עולים. אם העליונה ואחת התחתונות ידועות, השנייה היא ההפרש ביניהן.']
      : ['אין כאן צעד ראשון פשוט. קראו ללבנה אחת איקס, ובנו ממנה את השאר.', 'לבנה באמצע נספרת פעמיים, או יותר, בדרך למעלה: שתי קומות מעליה כבר יש שני איקסים.'];
    return item(ctx, 'gen-pyramid-sum', { k: 'pyramid', rows: layers(v.map((x, c) => (c === ask ? '?' : clues.includes(c) ? x : null))) }, answer, wording(ctx, ASK.sums), hints,
      `השורה התחתונה היא ${v.slice(6).join(', ')}, כל קומה היא סכומי הקומה שמתחתיה, והמספר החסר הוא ${answer}.`);
  });
}
const pyramid = (ctx) => (ctx.level === 3 || (ctx.level === 2 && ctx.s % 2) ? sumPyramid(ctx) : hiddenPyramid(ctx));

// ---- na: chains of arrows, each kind of arrow does one unknown thing ------------------------------------------------------
const ALL_OPS = [...range(40).flatMap((k) => [['+', k + 1], ['-', k + 1]]), ...[2, 3, 4, 5].flatMap((k) => [['*', k], ['/', k]])];
const run = (x, [o, k]) => (o === '+' ? x + k : o === '-' ? x - k : o === '*' ? x * k : x % k ? NaN : x / k);
const undo = (x, [o, k]) => (o === '+' ? x - k : o === '-' ? x + k : o === '/' ? x * k : x % k ? NaN : x / k);
const KIND = ['החץ הרגיל', 'החץ הכפול', 'החץ המנוקד'];
const opText = ([o, k]) => ({ '+': `מוסיף ${k}`, '-': `מחסיר ${k}`, '*': `כופל ב־${k}`, '/': `מחלק ב־${k}` })[o];
// the chain worked out from one known number, or null when it does not fit the others
function follow({ nodes, kinds }, ops) {
  const at = nodes.findIndex(whole);
  if (at < 0) return null;
  const v = nodes.slice();
  for (let i = at; i < kinds.length; i++) v[i + 1] = run(v[i], ops[kinds[i]]);
  for (let i = at; i > 0; i--) v[i - 1] = undo(v[i], ops[kinds[i - 1]]);
  return v.every((x, i) => whole(x) && (!whole(nodes[i]) || nodes[i] === x)) ? v : null;
}
function arrows(ctx) {
  const { level } = ctx;
  return draw(ctx, (r) => {
    const n = level === 1 ? 2 : 3;
    const pool = level === 1 ? [['+', r.int(3, 15)], ['-', r.int(2, 12)], ['*', 2], ['*', 3]] : [['+', r.int(4, 25)], ['-', r.int(3, 20)], ['*', r.pick([2, 3])], ['/', r.pick([2, 3])], ['*', r.pick([2, 3, 4])]];
    const ops = r.some(pool, n);
    if (new Set(ops.map(String)).size < n || ops.every(([o]) => o === '+' || o === '-')) return null;
    const chains = range(level === 1 ? 2 : 3).map(() => {
      const kinds = range(3).map(() => r.int(0, n - 1));
      const nodes = [r.int(2, 40)];
      kinds.forEach((k) => nodes.push(run(nodes[nodes.length - 1], ops[k])));
      return { kinds, nodes };
    });
    const every = chains.flatMap((c) => c.nodes);
    if (every.some((x) => !whole(x) || x < 1 || x > (level === 1 ? 120 : 200))) return null;
    if (chains.some((c) => new Set(c.nodes).size < 4 || new Set(c.kinds).size < 2)) return null;
    const last = chains.length - 1;
    const spot = level === 1 ? 3 : r.pick([0, 3]);
    const answer = chains[last].nodes[spot];
    const shown = chains.map((c) => ({ kinds: c.kinds, nodes: c.nodes.slice() }));
    shown[last].nodes[spot] = '?';
    if (level === 2) shown[last].nodes[spot ? 2 : 1] = null; // two arrows in a row before the answer
    if (level === 3) { shown[last].nodes[spot ? 2 : 1] = null; shown[0].nodes[r.int(1, 2)] = null; shown[1].nodes[r.int(1, 2)] = null; }
    // what each kind can be, from the arrows with a number on both sides
    const pairs = range(n).map((k) => shown.flatMap((c) => c.kinds.flatMap((q, i) => (q === k && whole(c.nodes[i]) && whole(c.nodes[i + 1]) ? [[c.nodes[i], c.nodes[i + 1]]] : []))));
    const open = pairs.filter((p) => !p.length).length;
    if (level < 3 ? pairs.some((p) => p.length < 1) || pairs.filter((p) => p.length > 1).length < n - 1 : open !== 1) return null;
    if (shown[last].kinds.some((k, i) => !(spot ? i >= 1 : i < 2) && !pairs[k].length && level < 3)) return null;
    const can = pairs.map((p) => ALL_OPS.filter((o) => p.every(([a, b]) => run(a, o) === b)));
    const found = new Set();
    const tryAll = (k, chosen) => {
      if (k === n) { const w = shown.map((c) => follow(c, chosen)); if (w.every(Boolean)) found.add(`${chosen.join('|')}=${w[last][spot]}`); return; }
      for (const o of can[k]) tryAll(k + 1, [...chosen, o]);
    };
    tryAll(0, []);
    if (found.size !== 1) return null;
    const easy = pairs.findIndex((p) => p.length > 1);
    return item(ctx, 'gen-arrows', { k: 'arrows', chains: shown }, answer, wording(ctx, ASK.na),
      ['חפשו חץ שיש מספר בשני הצדדים שלו, ובדקו את אותו סוג חץ גם במקום אחר.', `${KIND[easy < 0 ? 0 : easy]} ${opText(ops[easy < 0 ? 0 : easy])}.${level === 3 ? ' כשעיגול ריק, עברו שני חצים בבת אחת.' : level === 1 ? ' עכשיו מצאו מה עושה החץ השני.' : ' עכשיו מצאו מה עושים האחרים.'}`],
      `${ops.map((o, k) => `${KIND[k]} ${opText(o)}`).join(', ')}, ולכן המספר החסר הוא ${answer}.`);
  });
}

// ---- the list ---------------------------------------------------------------------------------------------------------------------
export const NUMBERS = {
  ns: (level, seed) => series(context('ns', level, seed)),
  nc: (level, seed) => circles(context('nc', level, seed)),
  np: (level, seed) => pyramid(context('np', level, seed)),
  na: (level, seed) => arrows(context('na', level, seed)),
  ng: (level, seed) => grid(context('ng', level, seed)),
};
