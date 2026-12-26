// Recomputes the answer of every riddle in content/traps.json without looking at the stored one.
// Run: node tools/verify-traps.mjs   (exit 1 on a difference, a missing id or an unknown id)
import fs from 'node:fs';
const file = new URL('../content/traps.json', import.meta.url);
const items = JSON.parse(fs.readFileSync(file, 'utf8'));

// ---- helpers
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const avg = (a) => sum(a) / a.length;
const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
const hhmm = (m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
// exact fraction to the Hebrew option text
const FR = [[0, 'אפס'], [1 / 4, 'רבע'], [1 / 3, 'שליש'], [1 / 2, 'חצי'], [2 / 3, 'שני שלישים'], [3 / 4, 'שלושה רבעים']];
const frac = (x) => FR.find(([v]) => Math.abs(v - x) < 1e-9)?.[1] ?? `no name for ${x}`;
// for "about" questions: the listed percentage closest to the computed one
const nearest = (x, opts) => opts.map((o) => [Math.abs(parseFloat(o.replace(/[^\d.]/g, '')) - x), o]).sort((a, b) => a[0] - b[0])[0][1];
const opts = (id) => items.find((r) => r.id === id).options;
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const smallest = (from, ok) => { let n = from; while (!ok(n)) n++; return n; };

const calc = {
  // ---- rates
  't-001': () => { const d = 120; return (2 * d) / (d / 40 + d / 120); },
  't-002': () => { const left = 40 / 80 - 20 / 40; return left <= 0 ? 'אי אפשר להגיע לממוצע כזה' : `${20 / left} קמ״ש`; },
  't-003': () => { const a = 12000 / 5 - 12000 / 6, b = 12000 / 15 - 12000 / 20; return a > b ? 'משפחת ברק' : a < b ? 'משפחת שקד' : 'שתיהן חוסכות אותה כמות'; },
  't-004': () => { const parts = 6; const build = parts / 2, net = parts / 3; return parts / (build - net); }, // closet = 6 parts
  't-005': () => { let pos = 0, t = 0; while (pos < 60 - 1e-9) { pos += 60 / 60 + 60 / 30; t++; } return t; }, // 60 steps, second by second
  't-006': () => avg([...Array(10).fill(5), ...Array(30).fill(3)]),
  't-007': () => smallest(0, (n) => (48 + 5 * n) * 10 === 49 * (10 + n)),
  't-008': () => 120 / (60 / 6 + 60 / 12),
  't-009': () => avg([10, 30].flatMap((s) => Array(s).fill(s))),
  't-010': () => { const s = [...Array(9).fill(10000), 110000]; return s.filter((x) => x < avg(s)).length; },
  't-011': () => { const calm = 16 / 12, storm = 8 / 16 + 8 / 8; return Math.abs(calm - storm) < 1e-9 ? 'הזמן זהה בשני הימים' : storm > calm ? 'ביום הסוער' : 'ביום בלי הרוח'; },
  't-012': () => { const free = [4, 4]; for (let i = 0; i < 5; i++) { const k = free.indexOf(Math.min(...free)); free[k] += 4; } return Math.min(...free); },
  't-013': () => (4 * 30 + 0) / 5,
  't-014': () => 60 / 1.5,
  't-015': () => { let wash = 0, dry = 0; for (let i = 0; i < 3; i++) { wash += 1; dry = Math.max(dry, wash) + 1; } return dry; },
  't-016': () => smallest(0, (x) => 6 * 8000 + x >= 7 * 9000),
  // ---- percent
  't-017': () => { const up = 5000 + (5000 * 10) / 100; return up - (up * 10) / 100; },
  't-018': () => { const p = 1000; const half = p - (p * 50) / 100; const end = half - (half * 20) / 100; return ((p - end) / p) * 100; },
  't-019': () => smallest(1, (x) => x * 118 >= 5900 * 100),
  't-020': () => { const dry = (20 * 10) / 100; return (dry * 100) / (100 - 80); },
  't-021': () => ((12 - 10) / 10) * 100,
  't-022': () => { // 20 people; circular placement of those who miss, smallest triple overlap
    let best = 20; for (let b = 0; b < 20; b++) for (let c = 0; c < 20; c++) { const miss = new Set([...range(0, 3), ...range(0, 4).map((i) => (b + i) % 20), ...range(0, 5).map((i) => (c + i) % 20)]); best = Math.min(best, 20 - miss.size); } return best * 5; },
  't-023': () => { const d = (9 + 30) / (10 + 100), y = (80 + 2) / (100 + 10); if (!(9 / 10 > 80 / 100 && 30 / 100 > 2 / 10)) return 'story broken'; return y > d ? 'ליעל' : 'לדנה'; },
  't-024': () => ((200 - (100 + 50)) / 200) * 100,
  't-025': () => { const m = { 'קודם ה־20% ואחר כך הקופון': 400 * 0.8 - 50, 'קודם הקופון ואחר כך ה־20%': (400 - 50) * 0.8, 'להפעיל רק את ה־20%': 400 * 0.8 }; return Object.entries(m).sort((a, b) => a[1] - b[1])[0][0]; },
  't-026': () => { const same = range(1, 500).every((x) => x * 90 * 118 === x * 118 * 90 && Math.abs(x * 0.9 * 1.18 - x * 1.18 * 0.9) < 1e-9); return same ? 'הסכום הסופי זהה בשני הסדרים' : '?'; },
  't-027': () => ((3 * 3 - 2 * 2) / (2 * 2)) * 100,
  't-028': () => smallest(1, (x) => x - x / 4 === 360),
  't-029': () => { const c1 = smallest(1, (x) => x * 120 === 120000), c2 = smallest(1, (x) => x * 80 === 120000); const r = 2400 - c1 - c2; return r === 0 ? 'יצאנו בדיוק באפס' : `${r < 0 ? 'הפסד' : 'רווח'} של ${Math.abs(r)} שקל`; },
  't-030': () => { const a = 10000 * 1.1, b = 10000 * 1.05 * 1.05; return b - a > 1e-6 ? 'בחברה השנייה' : a - b > 1e-6 ? 'בחברה הראשונה' : 'המשכורת זהה'; },
  't-031': () => { const before = 800 / 100, after = 800 / 80; return ((after - before) / before) * 100; },
  't-032': () => (((20 * 80) / 100) * 50) / 100,
  't-033': () => range(1, 1000).filter((n) => (n * 60) % 100 === 0 && 2 * ((n * 60) / 100) === n + 10).at(0),
  't-034': () => { const more = 30 / 150, off = (30 * 2) / 3 / 100; return Math.abs(more - off) < 1e-12 ? 'המחיר לגרם זהה' : more < off ? 'בחבילה עם 50% יותר קפה' : 'בחבילה עם שליש הנחה'; },
  // ---- probability (full enumeration unless noted)
  't-035': () => { const f = ['GG', 'GB', 'BG', 'BB'].filter((x) => x.includes('G')); return frac(f.filter((x) => x === 'GG').length / f.length); },
  't-036': () => { let win = 0, all = 0; for (const prize of [0, 1, 2]) for (const pick of [0, 1, 2]) { const can = [0, 1, 2].filter((b) => b !== pick && b !== prize); for (const open of can) { const w = 1 / can.length; all += w; if ([0, 1, 2].find((b) => b !== pick && b !== open) === prize) win += w; } } return frac(win / all); },
  't-037': () => nearest(100 * (1 - range(0, 22).reduce((p, i) => (p * (365 - i)) / 365, 1)), opts('t-037')),
  't-038': () => { const fake = 1, falseBeeps = 999 * 0.01; return nearest((100 * fake) / (fake + falseBeeps), opts('t-038')); },
  't-039': () => { const sides = [[1, 1], [1, 0], [0, 0]].flatMap(([a, b]) => [[a, b], [b, a]]).filter(([up]) => up); return frac(sides.filter(([, down]) => down).length / sides.length); },
  't-040': () => { let hit = 0; for (let n = 0; n < 6 ** 6; n++) if (n.toString(6).padStart(6, '0').includes('5')) hit++; return nearest((100 * hit) / 6 ** 6, opts('t-040')); },
  't-041': () => { const d = [[0, 0], [0, 1], [1, 0], [1, 1]]; return (100 * d.filter(([a, b]) => a || b).length) / 4; },
  't-042': () => { const N = 40000; let w = 0; for (let i = 0; i < N; i++) { const t = ((i + 0.5) / N) * 40; w += t < 10 ? 10 - t : 40 - t; } return Math.round((w / N) * 1e6) / 1e6; },
  't-043': () => { const N = 20000; let s = 0; for (let i = 0; i < N; i++) { const t = ((i + 0.5) / N) * 20; const north = 20 - t, south = t < 5 ? 5 - t : 25 - t; if (south < north) s++; } return (100 * s) / N; },
  't-044': () => { let a = 0, b = 0; for (const x of range(1, 6)) for (const y of range(1, 6)) { if (x + y === 11) a++; if (x + y === 12) b++; } return a === b ? 'הסיכוי זהה' : a === 2 * b ? 'שש־בש, פי שניים' : a === 3 * b ? 'שש־בש, פי שלושה' : 'פעמיים 6, פי שניים'; },
  't-045': () => { // exact: f(k) = chance that the last is fine when the chooser has k free seats incl. seat 1 and the last one
    const f = [0, 1, 1 / 2]; for (let k = 3; k <= 50; k++) f[k] = (1 + sum(range(2, k - 1).map((j) => f[k - j + 1]))) / k; return frac(f[50]); },
  't-046': () => { const p = perms([0, 1, 2, 3]); return frac(p.filter((x) => x.filter((v, i) => v === i).length === 3).length / p.length); },
  't-047': () => { let h = 0; for (let n = 0; n < 1024; n++) if ([...n.toString(2)].filter((c) => c === '1').length === 5) h++; return nearest((100 * h) / 1024, opts('t-047')); },
  't-048': () => { const s = ['b', 'b', 'w', 'w']; let ok = 0, all = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { all++; if (s[i] === s[j]) ok++; } return frac(ok / all); },
  't-049': () => { const p = perms([1, 2, 3, 4, 5]); return `1 מתוך ${p.length / p.filter((x) => x[2] === 1).length}`; },
  // ---- counting
  't-050': () => { const perFloor = 12 / (4 - 1); return perFloor * (8 - 1); },
  't-051': () => { let h = 0, m = 0; for (;;) { m++; h += 3; if (h >= 10) return m; h -= 2; } },
  't-052': () => { let n = 0; for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) if (i >> 1 !== j >> 1) n++; return n; },
  't-053': () => { let n = 0; for (let d = Date.UTC(2026, 7, 12); d <= Date.UTC(2026, 7, 20); d += 864e5) n++; return n; },
  't-054': () => new Set(range(45, 62).map((p) => Math.ceil(p / 2))).size,
  't-055': () => { let n = 0; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (r % 4 === 0 || c % 4 === 0) n++; return n; },
  't-056': () => { let n = 0; for (let e = 1; e <= 8; e++) n += e + 1; return n; },
  't-057': () => range(0, 18).find((both) => 20 - both + (18 - both) + both + 5 === 30),
  't-058': () => smallest(1, (n) => { for (let r = 0; r <= Math.min(10, n); r++) { const l = n - r; if (l <= 10 && (r === 0 || l === 0)) return false; } return true; }),
  't-059': () => { const n = (k) => range(0, 9999).filter((x) => { const s = new Set(String(x).padStart(4, '0')); return s.size === k && [...s].every((d) => +d < k); }).length; const a = n(3), b = n(4); return a > b ? 'כשיש טביעות על 3 ספרות' : a < b ? 'כשיש טביעות על 4 ספרות' : 'אותו מספר בשני המקרים'; },
  't-060': () => { let n = 0; for (const side of [0, 1]) for (let m = 0; m <= 100; m += 10) n++; return n; },
  't-061': () => new Set(range(0, 99).map((i) => (i * 5) % 60)).size,
  't-062': () => { // 4 lines in general position: pieces = 1 + lines + crossings inside the circle
    const L = [[1, 0.1, 0.1], [0.2, 1, 0.15], [1, 1, -0.1], [1, -0.8, 0.2]]; const pts = new Set(); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const [a, b, c] = L[i], [d, e, f] = L[j], D = a * e - b * d; const x = (c * e - b * f) / D, y = (a * f - c * d) / D; if (x * x + y * y < 1) pts.add(x.toFixed(6) + ',' + y.toFixed(6)); } if (pts.size !== 6) return 'bad sample'; return 1 + 4 + pts.size; }, // 6 = every pair crosses, the maximum
  't-063': () => { let n = 0; for (let a = 0; a < 3; a++) { n++; for (let b = 0; b < 3; b++) { n++; for (let c = 0; c < 3; c++) n++; } } return n; },
  't-064': () => smallest(1, (n) => n - 9 + 1 === 9),
  't-065': () => smallest(7, (n) => Math.abs(7 - (n - 7 + 1)) - 1 === 3),
  't-066': () => { let n = 0; for (let t = 0; t < 3; t++) for (let b = t; b < 3; b++) for (let l = 0; l < 4; l++) for (let r = l; r < 4; r++) n++; return n; },
  't-067': () => { let n = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 2; c++) n++; return n; },
  't-068': () => range(0, 999).filter((x) => String(x).padStart(3, '0').includes('7')).length,
  't-069': () => { const m = Array(12).fill(0); let n = 0; for (;;) { const k = m.indexOf(Math.min(...m)); m[k]++; n++; if (m[k] === 3) return n; } }, // most spread-out guests
  // ---- reading
  't-070': () => items.find((r) => r.id === 't-070').lines.filter((l) => /עלו|עלה/.test(l)).length,
  't-071': () => DAYS[range(0, 6).find((today) => (today - 1 + 2) % 7 === 4)],
  't-072': () => [...items.find((r) => r.id === 't-072').lines[0]].filter((ch) => ch === 'ש').length,
  't-073': () => { const start = 4; if (!(start <= 4 && 22 >= 17)) return 'אסור היה לחנות מלכתחילה'; return `${DAYS[start + 1]} ב־8:00`; },
  't-074': () => { let pot = range(1, 17); const spared = new Set(range(1, 9)); pot = pot.filter((m) => spared.has(m)); return pot.length; }, // everything outside the "except" group is taken out
  't-075': () => { const N = 5, worlds = range(0, N).filter((came) => !(came === 0)); const c = { 'לפחות שכן אחד הגיע': (k) => k >= 1, 'אף אחד לא הגיע': (k) => k === 0, 'כל השכנים הגיעו': (k) => k === N, 'רוב השכנים הגיעו': (k) => k > N / 2 }; return only(c, worlds); },
  't-076': () => { // worlds: is Ido on the list / did he enter, plus one more guest; rule: entered -> on the list
    const w = []; for (const e of [0, 1]) for (const l2 of [0, 1]) for (const e2 of [0, 1]) if (!e2 || l2) w.push({ e, l2, e2 }); const c = { 'עידו נכנס למסיבה': (x) => x.e, 'עידו לא נכנס למסיבה': (x) => !x.e, 'כל מי שברשימה נכנס': (x) => x.e && (!x.l2 || x.e2) }; return Object.values(c).some((f) => w.every(f)) ? '?' : 'אי אפשר לדעת אם עידו נכנס'; },
  't-077': () => { const boxes = { 'א׳': { lid: 'fragile' }, 'ב׳': { lid: 'plain' }, 'ג׳': { base: 'red' }, 'ד׳': { base: 'blue' } }; const need = Object.entries(boxes).filter(([, b]) => ['fragile', 'plain'].some((lid) => ['red', 'blue'].some((base) => (!b.lid || b.lid === lid) && (!b.base || b.base === base) && lid === 'fragile' && base !== 'red'))).map(([k]) => k); return need.length === 4 ? 'את כל הארבעה' : need.length === 1 ? `רק ${need[0]}` : need.join(' ו־'); },
  't-078': () => hhmm(18 * 60 + 10 + 60),
  't-079': () => { const t = 5 * 1440 + 20 - 30; return `${DAYS[Math.floor(t / 1440)]} ב־${hhmm(t % 1440)}`; },
  't-080': () => { const steps = { 1: () => 10, 2: (x) => x + 5, 3: (x) => x * 2 }; delete steps[2]; return Object.values(steps).reduce((x, f) => f(x), 0); },
  't-081': () => { // every world with 1..3 pastry kinds; flags: burekas, sesame, salty, hot
    const kinds = range(0, 15).map((n) => ({ b: n & 1, s: n & 2, m: n & 4, h: n & 8 })); const worlds = []; for (let a = 0; a < 16; a++) for (let b = a; b < 16; b++) for (let c = b; c < 16; c++) { const w = [kinds[a], kinds[b], kinds[c]]; if (w.some((x) => x.b && x.s) && w.every((x) => !(x.b && x.s) || x.m) && w.some((x) => x.m && x.h)) worlds.push(w); }
    return only({ 'חלק מהמאפים החמים מלוחים': (w) => w.some((x) => x.h && x.m), 'חלק מהבורקסים עם השומשום חמים': (w) => w.some((x) => x.b && x.s && x.h), 'כל המאפים החמים מלוחים': (w) => w.every((x) => !x.h || x.m), 'כל המאפים המלוחים הם בורקסים': (w) => w.every((x) => !x.m || x.b) }, worlds); },
  't-082': () => 2 * 50 + sum([4, 6, 9].map((a) => (a <= 6 ? 0 : 30))),
  't-083': () => sum(range(0, 6).map((d) => 20 - (d === 2 ? 14 : 8))),
  't-084': () => 20 * 60 - 10 + 30 - 20 * 60,
  // ---- money and time
  't-085': () => range(0, 22).find((x) => x + (x + 18) === 22),
  't-086': () => (14 * 60) / 10,
  't-087': () => ((200 + 50 - 200) / (200 + 50)) * 100,
  't-088': () => (13.5 + 2) - 10,
  't-089': () => { // Israel, night of 24-25 October 2026: real elapsed time between the two wall-clock times
    const wall = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms); let a, b; for (let t = Date.UTC(2026, 9, 24, 12); t < Date.UTC(2026, 9, 25, 12); t += 6e4) { const w = wall(t); if (w === '24, 23:00' || w === '24 23:00' || /^24\D+23:00$/.test(w)) a = t; if (/^25\D+07:00$/.test(w)) b = t; } return (b - a) / 36e5; },
  't-090': () => { // minute by minute over 1,440 days on a 12-hour dial; the slow clock loses 1/1440 of a minute each minute
    const DAY = 1440, HALF = 720 * DAY; let stopped = 0, slow = 0; for (let m = 0; m < 1440 * DAY; m++) { if (m % 720 === 0) stopped++; if (m % HALF === 0) slow++; }
    for (const m of [0, HALF, 2 * HALF]) { const shown = m - m / DAY; if ((m - shown) % 720 !== 0) return 'story broken'; }
    return stopped > slow ? 'השעון שעמד' : stopped < slow ? 'השעון שמפגר דקה ביממה' : 'שניהם באותה מידה'; },
  't-091': () => { const byDay = {}; for (const h of [22, 23, 24, 25]) { const d = Math.floor(h / 24); byDay[d] = Math.min(50, (byDay[d] || 0) + 20); } return sum(Object.values(byDay)); },
  't-092': () => { const net = (g) => g - (Math.min(g, 10000) * 20) / 100 - (Math.max(0, g - 10000) * 30) / 100; const d = net(11000) - net(10000); return d === 0 ? 'לא השתנה' : `${d > 0 ? 'עלה' : 'ירד'} ב־${Math.abs(d).toLocaleString('en-US')} שקל`; },
  't-093': () => { const each = (5 + 4) / 3; const price = 90 / each; return (5 - each) * price; },
  't-094': () => nearest((1 / 11) * 100, opts('t-094')),
  't-095': () => { const r = (40 * 20) / 100 - 20 * 1; return r === 0 ? 'יצאנו בדיוק באפס' : `${r < 0 ? 'הפסד' : 'חיסכון'} של ${Math.abs(r)} שקלים`; },
  't-096': () => { const d = new Date(Date.UTC(2026, 0, 1)); for (let paid = 1; paid < 10; paid++) d.setUTCMonth(d.getUTCMonth() + 1); return new Intl.DateTimeFormat('he', { month: 'long', timeZone: 'UTC' }).format(d); },
  't-097': () => { let t = 6 * 60 + 30; for (let ring = 1; ring < 5; ring++) t += 9; return hhmm(t); },
  't-098': () => { const wet = Array(10).fill(3); let h = 0; while (wet.some((x) => x > 0)) { h++; wet.forEach((x, i) => { wet[i] = x - 1; }); } return h; }, // every shirt dries during every hour
  't-099': () => 360 / (6 - 2) - 360 / 6,
  't-100': () => { const m = 8 * 50, y = 480; return m < y ? 'לשלם כל חודש בנפרד' : m > y ? 'המנוי השנתי' : 'המחיר יוצא זהה'; },
  // ---- lateral, where a calculation can still settle it
  't-101': () => { const t = Date.UTC(2025, 11, 31, 23, 0); const d = (tz) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: 'numeric', month: 'numeric' }).format(t); return d('Asia/Jerusalem').startsWith('01/01') || d('Asia/Jerusalem').startsWith('1/1') ? (d('America/New_York').startsWith('31/12') ? 'הדס נמצאת בניו יורק' : '?') : '?'; },
  't-102': () => { const press = Array(13).fill(0); for (let f = 1; f <= 12; f++) { press[f]++; press[0]++; } const top = press.indexOf(Math.max(...press)); return top === 0 ? 'הכפתור של הלובי' : `floor ${top}`; },
  't-103': () => { const w = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms).replace(/\D+/g, ' ').trim(); for (let t = Date.UTC(2026, 9, 24, 20); t < Date.UTC(2026, 9, 25, 4); t += 6e4) if (w(t) === '25 01 50' && w(t + 20 * 6e4) === '25 01 10') return 'באמצע הלילה עברו לשעון חורף'; return '?'; },
  't-105': () => { const ruti = { bulb: [1, 2], engine: [9, 10] }, avi = { bulb: [9, 3], engine: [1, 12] }; const mean = (g) => sum(Object.values(g).map(([n, h]) => n * h)) / sum(Object.values(g).map(([n]) => n)); const faster = Object.keys(ruti).every((k) => ruti[k][1] < avi[k][1]); return faster && mean(ruti) > mean(avi) ? 'אליה מגיעים יותר תיקונים מסובכים' : '?'; },
  't-108': () => { // one popular user linked to all, the others in a ring
    const n = 50, adj = range(0, n - 1).map(() => new Set()); const link = (a, b) => { adj[a].add(b); adj[b].add(a); }; for (let i = 1; i < n; i++) { link(0, i); link(i, i === n - 1 ? 1 : i + 1); } const mean = avg(adj.map((s) => s.size)); const friends = avg(adj.map((s) => avg([...s].map((j) => adj[j].size)))); return friends > 1.5 * mean ? 'מי שיש לו הרבה חברים נספר אצל הרבה אנשים' : '?'; },
  't-110': () => (Math.hypot(1, 1) > 1.3 ? 'מניחים אותו באלכסון בקופסה גדולה' : 'אין ברירה, אי אפשר לשלוח אותו'),
};
function only(claims, worlds) { const t = Object.entries(claims).filter(([, f]) => worlds.every(f)).map(([k]) => k); return t.length === 1 ? t[0] : `true claims: ${t.length}`; }

const noNumber = {
  't-104': 'survivorship reasoning: the sample holds only scooters that could still be ridden back',
  't-106': 'physics: a fridge moves heat inside the same closed room and adds its own electricity as heat',
  't-107': 'physics: a dry sweater at air temperature makes no heat, it only slows heat on its way in',
  't-109': 'motive, not a quantity: a single shoe left unwatched is not worth stealing',
};

let bad = 0, same = 0;
const fail = (m) => { bad++; console.log('FAIL ' + m); };
for (let i = 1; i <= 110; i++) { const id = 't-' + String(i).padStart(3, '0'); if (!items.some((r) => r.id === id)) fail(id + ' missing from traps.json'); if (!calc[id] && !noNumber[id]) fail(id + ' has no calculation and no reason'); if (calc[id] && noNumber[id]) fail(id + ' listed twice'); }
for (const r of items) {
  if (noNumber[r.id]) continue;
  if (!calc[r.id]) { fail(r.id + ' unknown id'); continue; }
  const got = calc[r.id](); const want = r.answerType === 'choice' ? r.options[r.answer] : r.answer;
  const ok = typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) < 1e-6 : got === want;
  if (ok) same++; else fail(`${r.id}: stored ${want}, computed ${got}`);
}
console.log(`${same} recomputed and equal, ${Object.keys(noNumber).length} without a number, ${bad} problems`);
for (const [id, why] of Object.entries(noNumber)) console.log(`  ${id}: ${why}`);
process.exit(bad ? 1 : 0);
