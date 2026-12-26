// Riddle text → pieces: plain text, numbers and times (always read left to right), blanks, highlighted letters.
const N = String.raw`\d+(?:[.,:/]\d+)*%?`;
const SIGNED = String.raw`(?:(?<![\p{L}\d־)-])[-−+])?${N}`;
const MATH = String.raw`${SIGNED}(?:\s?[-+−–×*÷/=→<>]\s?(?:${N}|\?))*`;
const PARTS = new RegExp(String.raw`(?<blank>_{2,})|\[(?<mark>[^\]]+)\]|(?<num>${MATH})`, 'gu');

// Straight quotes become the Hebrew ones.
const quotes = (s) => s.replace(/"/g, '״').replace(/(?<=[א-ת])'/g, '׳');

export function rich(text) {
  const out = [];
  let at = 0;
  const s = quotes(String(text));
  for (const m of s.matchAll(PARTS)) {
    if (m.index > at) out.push({ t: 'text', s: s.slice(at, m.index) });
    if (m.groups.blank) out.push({ t: 'blank' });
    else if (m.groups.mark) out.push({ t: 'mark', s: m.groups.mark });
    else out.push({ t: 'num', s: m.groups.num });
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push({ t: 'text', s: s.slice(at) });
  return out;
}

// How a riddle's `lines` are laid out:
//   grid   3x3 table · chips  a wrapping row of terms · sums   stacked statements (9 + 5 = 2)
//   rungs  a ladder of words, some missing · talk   "speaker: words" · list   anything else
export function layoutOf(item) {
  const lines = item.lines;
  if (!lines?.length) return null;
  const cells = lines.map((l) => l.trim().split(/\s+/));
  if (item.type === 'grid' && cells.length === 3 && cells.every((c) => c.length === 3)) return 'grid';
  if (item.type === 'word-ladder') return 'rungs';
  if (lines.some((l) => /[=→]/.test(l))) return 'sums';
  if (item.kind === 'series') return 'chips';
  if (lines.every((l) => /^[^:?]{1,18}: \S/.test(l) || /^\?: /.test(l))) return 'talk';
  return 'list';
}
