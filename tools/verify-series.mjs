// Proof for content/series.json. Run: node tools/verify-series.mjs
// 1. rebuilds every series from its own rule and compares visible terms + answer
// 2. rival check: simple competing rules that fit the visible terms and give another answer
// 3. format checks. Exits non-zero on any problem.
import fs from 'node:fs';
const file = process.argv[2] || new URL('../content/series.json', import.meta.url);
const items = JSON.parse(fs.readFileSync(file, 'utf8'));
const errors = [];
const fail = (id, m) => errors.push(`${id}: ${m}`);

// ---------- helpers
const range = (n, f = i => i) => Array.from({ length: n }, (_, i) => f(i));
const digits = n => [...String(n)].map(Number);
const sum = a => a.reduce((x, y) => x + y, 0);
const rev = s => [...String(s)].reverse().join('');
const iter = (seed, n, f) => { const a = [seed]; while (a.length < n) a.push(f(a.at(-1), a)); return a; };
const isPrime = n => n > 1 && range(n).slice(2).every(d => n % d);
const firstWhere = (n, test, from = 1) => { const a = []; for (let k = from; a.length < n; k++) if (test(k)) a.push(k); return a; };
const primes = n => firstWhere(n, isPrime);
const zip = (...t) => t[0].flatMap((_, i) => t.map(x => x[i])).filter(x => x !== undefined);
const count = (a, x) => a.filter(y => y === x).length;
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const mins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const p2 = n => String(n).padStart(2, '0');
const hhmm = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
const hmm = m => Math.floor(m / 60) + ':' + p2(m % 60);
const clock12 = m => { m = ((m % 720) + 720) % 720; return (Math.floor(m / 60) || 12) + ':' + p2(m % 60); };

const ABC = 'אבגדהוזחטיכלמנסעפצקרשת';
const FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const base = c => FINAL[c] || c;
const pos = c => ABC.indexOf(base(c)) + 1;
const letter = p => ABC[p - 1];
const VAL = Object.fromEntries([...ABC].map((c, i) => [c, i < 9 ? i + 1 : i < 18 ? (i - 8) * 10 : (i - 17) * 100]));
const gem = w => sum([...w].map(c => VAL[base(c)]));
const heb = w => [...w].filter(c => /[א-ת]/.test(c));

const FEM = ['', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר'];
const MASC = ['', 'אחד', 'שניים', 'שלושה', 'ארבעה', 'חמישה', 'שישה', 'שבעה', 'שמונה', 'תשעה', 'עשרה'];
const TENS = ['', '', 'עשרים', 'שלושים', 'ארבעים', 'חמישים', 'שישים', 'שבעים', 'שמונים', 'תשעים'];
function name(n, U = FEM) {
  if (n === 100) return 'מאה';
  if (n > 100 && n < 200) return 'מאה ' + ((n - 100) % 10 && n - 100 > 20 ? '' : 'ו') + name(n - 100, U);
  if (n <= 10) return U[n];
  if (n < 20) return ({ 12: U === FEM ? 'שתים' : 'שנים' }[n] || U[n - 10]) + (U === FEM ? ' עשרה' : ' עשר');
  return TENS[Math.floor(n / 10)] + (n % 10 ? ' ו' + U[n % 10] : '');
}
const nameLen = n => heb(name(n)).length;
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const HMONTHS = ['תשרי', 'חשוון', 'כסלו', 'טבת', 'שבט', 'אדר', 'ניסן', 'אייר', 'סיוון', 'תמוז', 'אב', 'אלול'];

// ---------- rules. seq: the full series in order. A property rule gives prop(term) and the
// wanted value per place; exactly one option may carry the wanted value.
const seq = (...a) => ({ seq: a.flat().map(String) });
const prop = (f, want) => ({ prop: f, want });
const grid = (row, test) => ({ grid: row, test });
const RULES = {
  's-001': () => seq(iter(13, 6, n => n + +rev(n))),
  's-002': () => seq(iter(16, 7, n => n + sum(digits(n)))),
  's-003': () => seq(iter(7, 7, n => n + n % 10)),
  's-004': () => seq(iter(679, 6, n => digits(n).reduce((a, b) => a * b))),
  's-005': () => seq(iter(7, 6, n => sum(digits(n).map(d => d * d)))),
  's-006': () => seq(primes(11).slice(4).map(rev)),
  's-007': () => { const best = [0]; for (let n = 1; n <= 10; n++) best[n] = 1 + Math.min(...[1, 2, 5, 10].filter(c => c <= n).map(c => best[n - c])); return seq(best.slice(1)); }, // fewest coins for n shekels
  's-008': () => seq([0.1, 0.5, 1, 2, 5, 10, 20, 50].map(x => Math.round(x * 100))),
  's-009': () => seq(range(8, i => new Date(Date.UTC(2023, i + 1, 0)).getUTCDate())),
  's-010': () => { const cups = []; const out = []; for (let row = 1; row <= 8; row++) { for (let c = 0; c < row; c++) cups.push([row, c]); out.push(cups.length); } return seq(out); },
  's-011': () => seq([0, 1, 2].flatMap(c => ['123', '456', '789', '*0#'].map(r => r[c]).filter(x => /\d/.test(x)))),
  's-012': () => seq([...ABC].slice(6, 13).map(c => VAL[c])),
  's-013': () => { let holders = ['0']; const out = [1]; while (out.length < 6) { holders = holders.flatMap(h => [h + 'a', h + 'b', h + 'c']); out.push(new Set(holders).size); } return seq(out); }, // every receiver writes to three new people
  's-014': () => seq(range(9, i => 12 * (i + 1 - Math.floor((i + 1) / 3)))),
  's-015': () => seq(range(12, i => range(i + 1, d => d + 1).filter(d => (i + 1) % d === 0).length)),
  's-016': () => seq(range(7, i => (i + 1) ** 2 + (i % 2 ? 1 : -1))),
  's-017': () => seq(range(5, i => (i + 1) ** (i + 1))),
  's-018': () => seq(range(9, i => (12).toString(i + 2))),
  's-019': () => seq(iter(8, 7, (n, a) => a.length === 1 ? 13 : sum(digits(a.at(-2))) + sum(digits(n)))),
  's-020': () => { const a = [1, 2, 3]; while (a.length < 8) a.push(sum(a.slice(-3))); return seq(a); },
  's-021': () => { const a = [1, 2]; while (a.length < 7) a.push(a.at(-1) * a.at(-2)); return seq(a); },
  's-022': () => { const a = [1]; for (const p of primes(7)) a.push(a.at(-1) + p); return seq(a); },
  's-023': () => { const m = { 0: 0, 1: 1, 6: 9, 8: 8, 9: 6 }; return seq(firstWhere(8, n => [...rev(n)].map(d => m[d] ?? 'x').join('') === String(n))); },
  's-024': () => seq(iter(3524, 5, n => { const d = [...String(n).padStart(4, '0')].sort(); return +[...d].reverse().join('') - +d.join(''); })),
  's-025': () => seq([[7, 2], [8, 5], [9, 4], [6, 5], [10, 3]].map(([a, b]) => `${a} + ${b} = ${a - b}${a + b}`)),
  's-026': () => seq(Object.entries({ ירושלים: 2, 'תל אביב': 3, חיפה: 4, דרום: 8, שרון: 9 }).map(([, v]) => '0' + v)),
  's-027': () => seq(iter(7, 8, n => n % 2 ? 3 * n + 1 : n / 2)),
  's-028': () => seq(range(4, i => [ABC[i], ABC[21 - i]]).flat()),
  's-029': () => seq(zip(primes(5), range(5, i => (i + 1) ** 2))),
  's-030': () => seq(zip([1, 2, 4, 8], [5, 10, 15, 20], [20, 17, 14, 11])),
  's-031': () => { const o = [2, 5, 1, 8, 3]; return seq(o.flatMap((x, i) => i < 4 ? [x, x + o[i + 1]] : [x])); },
  's-032': () => { const f = [1, 2]; while (f.length < 6) f.push(f.at(-1) + f.at(-2)); return seq(zip(f, [10, 9, 8, 7, 6])); },
  's-033': () => seq(range(5, i => letter(1 + 2 * i) + (9 - 2 * i))),
  's-034': () => seq([15, 28, 39, 47, 86].flatMap(n => [n, sum(digits(n))])),
  's-035': () => seq(iter(5, 8, (n, a) => a.length % 2 ? n * 2 : n - 3)),
  's-036': () => seq(zip([100, 95, 85, 70, 50], iter(1, 5, n => n * 2)), (() => { const a = [100]; for (let d = 5; d <= 20; d += 5) a.push(a.at(-1) - d); return a.join() === '100,95,85,70,50' ? [] : ['bad']; })()),
  's-037': () => seq(range(5, i => [10 + 10 * i, 90 - 10 * i]).flat()),
  's-038': () => seq(range(4, i => [MONTHS[2 * i], DAYS[2 * i]]).flat()),
  's-039': () => seq(range(5, i => `${2 ** i}${9 - 2 * i}${(i + 1) ** 2}`)),
  's-040': () => seq(zip(range(5, i => 6 + 2 ** i), range(5, i => 10 + 2 ** (i + 1)))),
  's-041': () => seq(range(5, i => `${p2(10 - i)}:${p2(5 + 11 * i)}`)),
  's-042': () => seq(iter('4', 5, s => s.replace(/(.)\1*/g, (r, d) => r.length + d))),
  's-043': () => seq(iter('2', 7, s => [...new Set(s)].sort().map(d => count([...s], d) + d).join(''))),
  's-044': () => { const g = [0, 1]; while (g.length < 16) g.push(1 + g[g.length - g[g[g.length - 1]]]); return seq(g.slice(1)); },
  's-045': () => prop(w => heb(w).length, [2, 3, 4, 5, 6]),
  's-046': () => seq(iter(28, 6, nameLen)),
  's-047': () => { const h = { 0: 1, 6: 1, 9: 1, 8: 2 }; return seq([88, 609, 100, 137, 8690].map(n => `${n} → ${sum(digits(n).map(d => h[d] || 0))}`)); },
  's-048': () => prop(s => { const d = digits(s); return d.every((x, i) => count(d, i) === x) ? d.length : -1; }, [4, 4, 5, 7, 8, 9]),
  's-049': () => seq(iter(0, 12, (n, a) => { const p = a.slice(0, -1).lastIndexOf(n); return p < 0 ? 0 : a.length - 1 - p; })),
  's-050': () => seq(firstWhere(8, n => { const d = digits(n); return d.every(x => count(d, x) === x); })),
  's-051': () => { let a = []; for (let k = 1; k <= 5; k++) a = [...a, k, ...(k < 5 ? a : [])]; return seq(a); },
  's-052': () => seq(['12', '42', '3115', '2342', '1533'].map(s => `${s} → ${s.match(/../g).map(([n, d]) => d.repeat(+n)).join('')}`)),
  's-053': () => { const s = [7, 4, 7, 7, 4]; return seq(s.flatMap((x, i) => [x, count(s.slice(0, i + 1), x)])); },
  's-054': () => { const a = [1]; let d = 2; while (a.length < 10) { while (a.includes(d)) d++; a.push(a.at(-1) + d++); } return seq(a); },
  's-055': () => seq(firstWhere(8, n => digits(n).every(d => d && n % d === 0), 10)),
  's-056': () => seq(range(10, i => nameLen(i + 1))),
  's-057': it => seq(it.prompt.replace(/[?]/g, '').split(' ').map(w => w[0])),
  's-058': () => seq(range(4, i => Array(i + 1).fill(i + 1)).flat()),
  's-059': () => seq(DAYS.map(d => d[0])),
  's-060': () => seq(MONTHS.slice(0, 8).map(d => d[0])),
  's-061': it => { const chain = it.lines.slice(0, 4); return prop((w, i) => { const prev = i ? chain[i - 1] : null; return heb(w).length === i + 2 && (!prev || base(prev.at(-1)) === w[0]); }, Array(5).fill(true)); },
  's-062': () => prop(w => ({ עגבנייה: 1, תות: 1, גזר: 2, לימון: 3, בננה: 3, מלפפון: 4, שמיים: 5, חציל: 6, כרובית: 'white' }[w]), [1, 2, 3, 4, 5, 6]), // place in the rainbow
  's-063': () => seq(range(9, i => DAYS[i % 7].at(-1))),
  's-064': () => { const END = Object.fromEntries(Object.entries(FINAL).map(([f, c]) => [c, f])); const flip = w => { const o = [...w].map(c => letter(23 - pos(c))); o.push(END[o.at(-1)] ?? o.at(-1)); o.splice(-2, 1); return o.join(''); }; return seq(['דג', 'זה', 'שק', 'בוז', 'חוט'].map(w => `${w} = ${flip(w)}`)); },
  's-065': () => seq(range(7, i => letter(1 + i * (i + 1) / 2))),
  's-066': () => seq([...ABC].filter(c => Object.values(FINAL).includes(c))),
  's-067': () => prop(w => [...w].map(base).join('') === rev([...w].map(base).join('')), Array(5).fill(true)),
  's-068': () => prop(w => { const N = { אחד: 1, אחת: 1, שתיים: 2, שניים: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6, שבע: 7, שמונה: 8, תשע: 9, עשר: 10, מאה: 100, אלף: 1000 }; const f = Object.keys(N).filter(k => w.includes(k)); return f.length === 1 ? N[f[0]] : f.length ? 'many' : 0; }, [1, 5, 7, 10, 100, 1000]),
  's-069': () => prop(w => pos(w.at(-1)), [1, 2, 3, 4, 5]),
  's-070': () => prop(w => w[0], [...'בוקרטוב']),
  's-071': () => seq([...'קראטוןםפ']),
  's-072': () => { const K = { a: 'ש', k: 'ל', t: 'א', n: 'מ', v: 'ה', g: 'ע', u: 'ו', s: 'ד', f: 'כ', i: 'ן', o: 'ם' }; return seq(['kt', 'nv', 'gus', 'fi', 'akuo'].map(w => `${w} = ${[...w].map(c => K[c]).join('')}`)); },
  's-073': () => { const f = U => firstWhere(7, n => !name(n, U).includes('ש')); if (f(FEM).join() !== f(MASC).join()) return seq('gender'); return seq(f(FEM)); },
  's-074': () => seq(range(10, i => i + 1).sort((a, b) => FEM[a] < FEM[b] ? -1 : 1).slice(0, 8)),
  's-075': () => seq(['כוכב חמה', 'נוגה', 'כדור הארץ', 'מאדים', 'צדק', 'שבתאי', 'אורנוס', 'נפטון'].map(w => w[0])),
  's-076': () => seq(['דו', 'רה', 'מי', 'פה', 'סול', 'לה', 'סי'].map(w => w[0])),
  's-077': () => seq(Object.entries({ שנייה: 1, דקה: 60, שעה: 3600, יום: 86400, שבוע: 604800, חודש: 2.6e6, שנה: 3.15e7 }).sort((a, b) => a[1] - b[1]).map(([w]) => w[0])),
  's-078': () => seq(range(6, i => i + 11).map(n => n === 15 ? 'טו' : n === 16 ? 'טז' : 'י' + letter(n - 10))),
  's-079': () => prop(w => ({ לוחות: 2, אבות: 3, אימהות: 4, חומשים: 5, 'סדרי משנה': 6, 'ימי השבוע': 7, קושיות: 4, 'כוסות יין': 4, מכות: 10 }[w]), [2, 3, 4, 5, 6, 7]),
  's-080': () => { const beats = { גדי: 'חתול', חתול: 'כלב', כלב: 'מקל', מקל: 'אש', אש: 'מים', מים: 'שור', שור: 'שוחט' }; return seq(iter('חתול', 6, x => beats[x])); },
  's-081': () => { const f = [1, 2]; while (f.length < 7) f.push(f.at(-1) + f.at(-2)); return seq(f.map(letter)); },
  's-082': () => prop(w => ({ נחש: 0, יען: 2, חמור: 4, דבורה: 6, עכביש: 8, 'מרבה רגליים': '>8', צב: 4, ברווז: 2, נמלה: 6 }[w]), [0, 2, 4, 6, 8, '>8']),
  's-083': () => prop(gem, [3, 5, 7, 9, 11, 13]),
  's-084': () => prop(w => ({ רמזור: 3, 'עונות השנה': 4, 'כף יד': 5, קובייה: 6, שבוע: 7, תמנון: 8, מכונית: 4, חתול: 4, חצובה: 3 }[w]), [3, 4, 5, 6, 7, 8]),
  's-085': it => { const LAT = { 'קריית שמונה': 33.21, חיפה: 32.79, נתניה: 32.33, 'תל אביב': 32.08, 'באר שבע': 31.25, אילת: 29.56, עכו: 32.93, ירושלים: 31.77, חדרה: 32.43 }; const v = it.lines.slice(0, 5).map(w => LAT[w]); return prop((w, i) => i < 5 ? i === 0 || LAT[w] < v[i - 1] : LAT[w] < v[4], Array(6).fill(true)); },
  's-086': () => seq([[9, 5], [10, 4], [8, 7], [11, 6], [7, 9]].map(([a, b]) => `${a} + ${b} = ${(a + b) % 12 || 12}`)),
  's-087': () => seq(iter(10, 6, m => 2 * m).map(hmm)),
  's-088': () => seq(iter(360, 6, (m, a) => m + 10 * a.length).map(hhmm)),
  's-089': () => seq(range(9, i => { const a = 30 * (i + 1); return Math.min(a, 360 - a); })),
  's-090': () => seq(range(5, i => `${p2(2 * i + 1)}/${p2(2 * i + 2)}`)),
  's-091': () => { const S = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }; return seq(range(9, i => S[i + 1].length)); },
  's-092': () => seq(range(5, i => hmm(190 - 40 * i))),
  's-093': () => seq(range(6, i => DAYS[3 * i % 7])),
  's-094': () => seq(range(6, i => `${p2(i + 2)}:${p2((i + 2) ** 2)}`)),
  's-095': () => seq(['3:00', '4:30', '1:15', '5:50', '8:20'].map(t => `${t} → ${clock12(720 - mins(t))}`)),
  's-096': () => seq(range(9, i => clock12(Math.round(i * 720 / 11)))),
  's-097': () => ({ whole: r => { const c = [0, 1, 2]; return [...r.map(sum), ...c.map(i => sum(r.map(x => x[i]))), sum(c.map(i => r[i][i])), sum(c.map(i => r[i][2 - i]))].every(s => s === 30); } }),
  's-098': () => grid((price, note, change) => note === [20, 50, 100, 200].find(n => n >= price) && price + change === note),
  's-099': () => grid((a, b, c) => sum(digits(a)) === b && sum(digits(b)) === c),
  's-100': () => grid((a, b, c) => a ** c === b),
  's-101': () => grid((a, b, c) => a * b * c === 36),
  's-102': () => ({ whole: r => r.every((x, i) => +x.join('') === (14 + i) ** 2) }),
  's-103': () => ({ whole: r => [r[0][0], r[0][1], r[0][2], r[1][2], r[2][2], r[2][1], r[2][0], r[1][0], r[1][1]].every((x, i) => x === 3 * (i + 1)) }),
  's-104': () => grid((wins, draws, points) => sum([...Array(wins).fill(3), ...Array(draws).fill(1)]) === points),
  's-105': () => grid((a, b, c) => a * a + b * b === c * c),
  's-106': () => ({ whole: r => { const s = r.flat(), start = Date.UTC(2023, 0, 22); return s.every((d, i) => new Date(start + 864e5 * (7 * Math.floor(i / 3) + i % 3)).getUTCDate() === d); } }),
  's-107': () => grid((a, b, c) => 10 * a + b === c * c),
  's-108': () => grid((a, b, c) => gcd(a, b) === c),
  's-109': () => grid((a, b, c) => pos(a) + pos(b) === pos(c)),
  's-110': () => grid((a, b, c) => 60 * a + b === c),
};

// ---------- 1. proof
const right = it => it.answerType === 'choice' ? it.options[it.answer] : String(it.answer);
let proved = 0;
for (let i = 1; i <= 110; i++) {
  const id = 's-' + String(i).padStart(3, '0'), it = items.find(x => x.id === id), before = errors.length;
  if (!it) { fail(id, 'missing item'); continue; }
  if (!RULES[id]) { fail(id, 'missing rule'); continue; }
  const r = RULES[id](it), full = it.lines.map(l => l.replace('?', right(it)));
  if (it.lines.join('|').split('?').length !== 2) fail(id, 'needs exactly one "?"');
  if (r.seq) {
    if (r.seq.join('|') !== full.join('|')) fail(id, `rule gives [${r.seq.join(', ')}] file has [${full.join(', ')}]`);
    const at = it.lines.findIndex(l => l.includes('?'));
    if (it.options && it.options.filter(o => it.lines[at].replace('?', o) === r.seq[at]).length !== 1) fail(id, 'options: not exactly one right');
  } else if (r.prop) {
    full.forEach((w, k) => { if (r.prop(w, k) !== r.want[k]) fail(id, `${w}: ${r.prop(w, k)} instead of ${r.want[k]}`); });
    if (full.length !== r.want.length) fail(id, 'length');
    const ok = it.options.filter(o => r.prop(o, full.length - 1) === r.want.at(-1));
    if (ok.length !== 1) fail(id, `options that fit: ${ok}`);
  } else {
    const parse = l => l.split(' ').map(x => /^\d+$/.test(x) ? +x : x);
    const test = rows => r.whole ? r.whole(rows) : rows.every(x => r.grid(...x));
    // the answer must be the only value from 0 to 2000 (or the only letter) that satisfies the rule
    const dom = it.dir === 'rtl' ? [...ABC] : range(2001, String);
    const fits = dom.filter(v => test(it.lines.map(l => parse(l.replace('?', v)))));
    if (fits.join() !== right(it)) fail(id, `values that fit the grid: ${fits}`);
  }
  if (errors.length === before) proved++;
}
for (const it of items) if (!RULES[it.id]) fail(it.id, 'item without a rule');

// a multiplier counts as simple when it, or its inverse, is a whole number or a half
const plain = q => Math.abs(q) <= 1000 && Math.abs(q) >= 0.001 && [q, 1 / q, 2 * q].some(x => near(x, Math.round(x)) && Math.round(x) !== 0);

// ---------- 2. rival check. Every model takes terms with null for the gap and returns predictions.
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const vis = t => t.map((v, i) => [i, v]).filter(([, v]) => v !== null);
const fitAll = (t, f) => vis(t).every(([i, v]) => near(f(i), v));
function polyRival(t, deg) { // arithmetic (1) or constant second difference (2)
  const p = vis(t); if (p.length < deg + 2) return [];
  const q = p.slice(0, deg + 1), g = t.indexOf(null);
  const f = x => sum(q.map(([xi, yi], i) => yi * q.reduce((m, [xj], j) => j === i ? m : m * (x - xj) / (xi - xj), 1)));
  return fitAll(t, f) ? [f(g)] : [];
}
function geoRival(t) {
  const p = vis(t); if (p.length < 3 || p.some(([, v]) => v <= 0)) return [];
  const r = (p[1][1] / p[0][1]) ** (1 / (p[1][0] - p[0][0])), f = x => p[0][1] * r ** (x - p[0][0]);
  return fitAll(t, f) ? [f(t.indexOf(null))] : [];
}
const simple = t => [...polyRival(t, 1).map(v => ['arithmetic', v]), ...geoRival(t).map(v => ['geometric', v])];
function run(t, step) { // forward simulation from the first terms; the gap is filled by the rule
  const a = []; for (let i = 0; i < t.length; i++) { const v = step(a, i); a.push(v === undefined ? t[i] : v); if (a[i] === null || !Number.isFinite(a[i]) || (t[i] !== null && !near(a[i], t[i]))) return null; } return a[t.indexOf(null)];
}
function rivals(t) {
  const out = [...simple(t), ...polyRival(t, 2).map(v => ['second difference', v])], g = t.indexOf(null), n = vis(t).length;
  const push = (nm, v) => { if (v !== null && v !== undefined) out.push([nm, v]); };
  if (g > 0 && n >= 4) for (let k = -20; k <= 20; k++) for (const q of [1, 2, 3]) { // a*x+b
    const a = k / q, i = t.findIndex((v, j) => v !== null && t[j + 1] !== null && j + 1 < t.length); const b = t[i + 1] - a * t[i];
    push(`${k}/${q}*x+${b}`, run(t, (s, j) => j ? a * s[j - 1] + b : undefined));
  }
  if (g > 1 && n >= 4) {
    const c = t[2] === null ? 0 : t[2] - t[1] - t[0];
    push('sum of previous two + c', run(t, (s, j) => j > 1 ? s[j - 1] + s[j - 2] + c : undefined));
    push('product of previous two', run(t, (s, j) => j > 1 ? s[j - 1] * s[j - 2] : undefined));
    push('difference of previous two', run(t, (s, j) => j > 1 ? Math.abs(s[j - 1] - s[j - 2]) : undefined));
    if (g > 2) push('sum of previous three', run(t, (s, j) => j > 2 ? s[j - 1] + s[j - 2] + s[j - 3] : undefined));
  }
  if (n >= 5) { // two interleaved simple series, each seen at least three times
    const tr = [0, 1].map(k => t.filter((_, i) => i % 2 === k)), h = g % 2, o = tr[1 - h];
    const okOther = o.length >= 3 && [1, 2].some(d => o.length >= d + 2 ? polyRival([...o, null], d).length : false) || geoRival([...o, null]).length || new Set(o).size === 1;
    if (okOther && vis(tr[h]).length >= 3) for (const [nm, v] of [...simple(tr[h]), ...polyRival(tr[h], 2).map(v => ['second difference', v])]) out.push(['interleaved ' + nm, v]);
  }
  if (g > 2 && n >= 4) { // alternating operations
    const ops = (x, y) => [[`+${y - x}`, v => v + y - x], ...(x && plain(y / x) ? [[`*${y / x}`, v => v * y / x]] : [])];
    for (const [n1, f1] of ops(t[0], t[1])) for (const [n2, f2] of ops(t[1], t[2])) push(`alternating ${n1} ${n2}`, run(t, (s, j) => j ? (j % 2 ? f1 : f2)(s[j - 1]) : undefined));
  }
  return out;
}
function gridRivals(rows) { // relations fitted on the two full rows (and on the columns), with one free constant
  const out = []; const T = [['a+b', (a, b) => a + b], ['a-b', (a, b) => a - b], ['b-a', (a, b) => b - a], ['a*b', (a, b) => a * b], ['a*b+a', (a, b) => a * b + a], ['a*b+b', (a, b) => a * b + b],
    ['a*b-a', (a, b) => a * b - a], ['a*b-b', (a, b) => a * b - b], ['a*b+a+b', (a, b) => a * b + a + b], ['a*b-a-b', (a, b) => a * b - a - b], ['a', a => a], ['b', (a, b) => b], ['2a+b', (a, b) => 2 * a + b], ['a+2b', (a, b) => a + 2 * b],
    ['3a+b', (a, b) => 3 * a + b], ['a+3b', (a, b) => a + 3 * b], ['2a-b', (a, b) => 2 * a - b], ['2b-a', (a, b) => 2 * b - a], ['a^2+b', (a, b) => a * a + b], ['a+b^2', (a, b) => a + b * b], ['a^2+b^2', (a, b) => a * a + b * b],
    ['a^2-b', (a, b) => a * a - b], ['b^2-a', (a, b) => b * b - a], ['a^2', a => a * a], ['b^2', (a, b) => b * b], ['a^b', (a, b) => a ** b], ['b^a', (a, b) => b ** a], ['(a+1)^2*b', (a, b) => (a + 1) ** 2 * b]];
  const cols = [0, 1, 2].map(i => rows.map(r => r[i]));
  for (const [way, m] of [['rows', rows], ['columns', cols]]) {
    const r = m.findIndex(x => x.includes(null)), g = m[r].indexOf(null), [i, j] = [0, 1, 2].filter(k => k !== g), full = m.filter((_, k) => k !== r);
    for (const [nm, f] of T) {
      const [k1, k2] = full.map(x => x[g] - f(x[i], x[j])); if (near(k1, k2)) out.push([`${way} ${nm}${k1 ? ' + ' + k1 : ''}`, f(m[r][i], m[r][j]) + k1]);
      const [q1, q2] = full.map(x => x[g] / f(x[i], x[j])); if (q1 !== 1 && Number.isFinite(q1) && plain(q1) && near(q1, q2)) out.push([`${way} (${nm}) * ${q1}`, f(m[r][i], m[r][j]) * q1]);
    }
  }
  return out;
}
const toNum = s => s === '?' ? null : /^\d+$/.test(s) ? +s : /^\d+:\d\d$/.test(s) ? mins(s) : /^[א-ת]$/.test(s) ? pos(s) : NaN;
let flagged = 0, tested = 0, agree = 0;
for (const it of items) {
  let found;
  if (it.type === 'grid') found = gridRivals(it.lines.map(l => l.split(' ').map(toNum)));
  else { const t = it.lines.map(toNum); if (t.some(Number.isNaN)) continue; found = rivals(t); }
  tested++;
  const ans = toNum(right(it)); let bad = false;
  for (const [nm, v] of found) { if (near(v, ans)) agree++; else { bad = true; console.log(`RIVAL ${it.id}: "${nm}" gives ${+v.toFixed(3)}, answer is ${ans}`); } }
  if (bad) { flagged++; fail(it.id, 'rival rule with another answer'); }
}

// ---------- 3. format
const TYPES = ['numbers-twist', 'interleaved', 'self-describing', 'letters', 'clocks', 'grid'];
const tally = k => items.reduce((o, x) => (o[x[k]] = (o[x[k]] || 0) + 1, o), {});
if (items.length !== 110 || new Set(items.map(x => x.id)).size !== 110) fail('file', 'needs 110 unique ids');
for (const it of items) {
  const strs = [it.prompt, it.explain, ...it.hints, ...it.lines, ...(it.options || [])];
  if (it.kind !== 'series' || !TYPES.includes(it.type) || ![1, 2, 3].includes(it.level)) fail(it.id, 'kind, type or level');
  if (!['original', 'classic, reworded'].includes(it.origin) || !it.explain || it.hints.length !== 2) fail(it.id, 'origin, explain or hints');
  if (strs.some(s => typeof s !== 'string' || !s.trim() || /[–—]/.test(s))) fail(it.id, 'empty string or long dash');
  if (it.prompt.length > 220) fail(it.id, 'prompt too long');
  if (it.dir !== (/[א-ת]/.test(it.lines.join('')) ? 'rtl' : 'ltr')) fail(it.id, 'dir');
  if (it.answerType === 'choice') { if (it.options.length !== 4 || new Set(it.options).size !== 4 || !(it.answer in it.options)) fail(it.id, 'options'); }
  else if (it.answerType === 'number' ? typeof it.answer !== 'number' : !(typeof it.answer === 'string' && Array.isArray(it.accept))) fail(it.id, 'answer type');
  if (it.type !== 'grid' && it.lines.length < 5) fail(it.id, 'fewer than four visible terms');
  const a = right(it).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  it.hints.forEach((h, k) => { if (new RegExp(`(^|[^\\dא-ת:])${a}(?![\\dא-ת:])`).test(h)) fail(it.id, `hint ${k + 1} contains the answer ${a}`); });
}
if (new Set(items.map(x => x.prompt)).size !== items.length) fail('file', 'repeated prompt');
for (const [t, n] of Object.entries(tally('type'))) if (n > 27.5) fail('file', `${t} is over a quarter`);
const places = items.filter(x => x.options).reduce((a, x) => (a[x.answer]++, a), [0, 0, 0, 0]);
if (Math.max(...places) - Math.min(...places) > 2) fail('file', 'right option not spread evenly');

console.log(`proof: ${proved}/110 rebuilt and equal`);
console.log(`rival check: ${tested} series tested, ${flagged} flagged (${agree} simple rules fit and give the same answer)`);
console.log('type', tally('type'), '\nlevel', tally('level'), '\nanswerType', tally('answerType'), '\nright option place', places);
if (errors.length) { console.log('\nPROBLEMS\n' + errors.join('\n')); process.exit(1); }
console.log('all checks passed');
