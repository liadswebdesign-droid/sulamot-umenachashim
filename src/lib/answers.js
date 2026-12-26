// Is this answer right? Choices are compared by index, numbers by value, words forgivingly.
const FINALS = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };

// Nikud, spaces, maqaf, quotes, geresh and punctuation do not count, and a final letter equals its plain form.
export const plain = (s) => String(s)
  .normalize('NFKD')
  .replace(/[\u0591-\u05C7]/g, '')
  .replace(/[^\p{L}\p{N}]/gu, '')
  .replace(/[ךםןףץ]/g, (c) => FINALS[c])
  .toLowerCase();

export function sameWord(a, b) {
  const x = plain(a);
  const y = plain(b);
  if (!x || !y) return false;
  if (x === y) return true;
  // a leading ה more or less ("פרפר" / "הפרפר"), but only when a real word remains
  return Math.min(x.length, y.length) >= 2 && ('ה' + x === y || 'ה' + y === x);
}

// "15,000" → 15000 · "3,5" and "3.5" → 3.5 · anything else that is not a number → null
export function parseNumber(s) {
  let t = String(s).replace(/[\s₪%]/g, '').replace(/−/g, '-');
  t = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}
const near = (a, b) => Math.abs(a - b) < 1e-9;

// One letter wrong, missing or extra: a slip of the finger, not a wrong idea. Never offered where single letters ARE the riddle.
const LETTER_TYPES = new Set(['anagram', 'letter-change', 'word-ladder', 'letters', 'hidden-word']);
function oneSlip(a, b) {
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (s, n) => s.slice(i + n);
  return rest(a, 1) === rest(b, 1) || rest(a, 1) === rest(b, 0) || rest(a, 0) === rest(b, 1);
}

// → 'empty' | 'right' | 'trap' | 'almost' | 'wrong'.  input: an option index (choice) or what was typed.
export function check(item, input) {
  if (item.answerType === 'choice') {
    if (!Number.isInteger(input) || input < 0 || input >= item.options.length) return 'empty';
    if (input === item.answer) return 'right';
    return item.trap !== undefined && input === trapIndex(item) ? 'trap' : 'wrong';
  }
  if (item.answerType === 'number') {
    const n = parseNumber(input);
    if (n === null) return 'empty';
    if (near(n, item.answer)) return 'right';
    return typeof item.trap === 'number' && near(n, item.trap) ? 'trap' : 'wrong';
  }
  const typed = plain(input);
  if (!typed) return 'empty';
  const good = [item.answer, ...(item.accept || [])];
  if (good.some((g) => sameWord(g, input))) return 'right';
  if (typeof item.trap === 'string' && sameWord(item.trap, input)) return 'trap';
  return !LETTER_TYPES.has(item.type) && good.some((g) => oneSlip(plain(g), typed)) ? 'almost' : 'wrong';
}

// `trap` holds the option's text; -1 when the riddle has none.
export const trapIndex = (item) => (item.trap === undefined || !item.options ? -1 : item.options.indexOf(item.trap));
// The right answer as it is written on screen (a figure option stays a figure).
export const answerShown = (item) => (item.answerType === 'choice' ? item.options[item.answer] : item.answer);
