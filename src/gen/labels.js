// Hebrew names for everything drawn: spoken labels (aria) of tiles, pieces and whole figures.
const NAME = {
  circle: ['עיגול', 'עיגולים'], square: ['ריבוע', 'ריבועים'], triangle: ['משולש', 'משולשים'], diamond: ['מעוין', 'מעוינים'], hexagon: ['משושה', 'משושים'],
  cross: ['פלוס', 'פלוסים'], star: ['כוכב', 'כוכבים'], heart: ['לב', 'לבבות'],
  arrow: ['חץ', 'חצים'], flag: ['דגל', 'דגלים'], house: ['בית', 'בתים'], comb: ['מסרק', 'מסרקות'], moon: ['סהר', 'סהרים'],
};
const FILL = { white: ['ריק', 'ריקים'], solid: ['מלא', 'מלאים'], stripes: ['מפוספס', 'מפוספסים'] };
const DIR = ['למעלה', 'למעלה וימינה', 'ימינה', 'למטה וימינה', 'למטה', 'למטה ושמאלה', 'שמאלה', 'למעלה ושמאלה'];
const PLACE = ['בפינה השמאלית העליונה', 'למעלה באמצע', 'בפינה הימנית העליונה', 'מימין באמצע', 'בפינה הימנית התחתונה', 'למטה באמצע', 'בפינה השמאלית התחתונה', 'משמאל באמצע'];
const NINE = [PLACE[0], PLACE[1], PLACE[2], PLACE[7], 'במרכז', PLACE[3], PLACE[6], PLACE[5], PLACE[4]];
const STROKE = ['צלע עליונה', 'צלע ימנית', 'צלע תחתונה', 'צלע שמאלית', 'אלכסון יורד', 'אלכסון עולה', 'קו אנכי באמצע', 'קו אופקי באמצע'];
const QUARTER = ['ימני עליון', 'ימני תחתון', 'שמאלי תחתון', 'שמאלי עליון'];
const CORNER = [PLACE[0], PLACE[2], PLACE[4], PLACE[6]];
const dir = (deg) => DIR[Math.round((((deg % 360) + 360) % 360) / 45)];
const one = (s, f) => `${NAME[s][0]} ${FILL[f][0]}`;
const many = (n, s, f) => (n === 1 ? `${NAME[s][0]} אחד ${FILL[f][0]}` : `${n} ${NAME[s][1]} ${FILL[f][1]}`);
const dots = (n) => (n === 1 ? 'נקודה אחת' : `${n} נקודות`);

export function tileLabel(t) {
  switch (t.k) {
    case 'badge': return `${one(t.s, t.f)}${t.r === undefined ? '' : ` שפונה ${dir(t.r)}`}, בתוך ${NAME[t.o][0]}`;
    case 'count': return many(t.n, t.s, t.f);
    case 'card': return `${one(t.s, t.f)} שפונה ${dir(t.r)}${t.b ? `, ומתחתיו ${dots(t.b)}` : ''}`;
    case 'nest': {
      const frame = { ball: 'עיגול עם נקודה', bar: 'ריבוע עם צלע עבה', gate: 'מסגרת עם פתח' }[t.v];
      return `${frame} בכיוון ${dir(t.or).replace(/^ל/, '')}, ובתוכו ${one(t.s, t.f)} שפונה ${dir(t.ir)}`;
    }
    case 'orbit': return `${one(t.s, t.f)} במרכז, כדור ${PLACE[t.p]}${t.q === undefined ? '' : `, מעוין ${PLACE[t.q]}`}`;
    default: {
      const what = {
        lines: () => t.on.map((q) => STROKE[q]).join(', '),
        dots: () => `נקודות מלאות: ${t.on.map((q) => NINE[q]).join(', ')}`,
        petal: () => `עלי כותרת: ${t.on.map((q) => DIR[q]).join(', ')}`,
      }[t.v]();
      const centre = t.s ? `. במרכז ${one(t.s, t.f)}` : t.in ? `. רבעים כהים במרכז: ${t.in.map((q) => QUARTER[q]).join(', ') || 'אין'}` : '';
      return what + centre;
    }
  }
}
export function cellLabel(c) {
  if (c.m === 'shape') return one(c.s, c.f) + (c.ring ? ' בטבעת' : '');
  return `${c.m === 'tri' ? 'משולש' : 'רבע עיגול'} ${FILL[c.f][0]} ${CORNER[c.r]}`;
}

const cellsLabel = (list, w, say) => Array.from({ length: list.length / w }, (_, i) => `שורה ${i + 1}: ${list.slice(i * w, i * w + w).map(say).join(' | ')}`).join('. ');
const ask = (say) => (v) => (v === '?' ? 'סימן שאלה' : say(v));
const number = (v) => (v === '?' ? 'סימן שאלה' : v === null ? 'ריק' : String(v));

export function figureLabel(figure) {
  switch (figure.k) {
    case 'tile': return tileLabel(figure.tile);
    case 'piece': return `פיסת שטיח. ${cellsLabel(figure.cells, figure.w, cellLabel)}`;
    case 'table': return `טבלת צורות, משמאל לימין. ${cellsLabel(figure.cells, 3, ask(tileLabel))}`;
    case 'strip': return `רצף צורות. ${figure.cells.map((c, i) => `${i + 1}: ${ask(tileLabel)(c)}`).join('. ')}`;
    case 'carpet': return `שטיח עם חלק חסר, משמאל לימין. ${cellsLabel(figure.cells, figure.w, ask(cellLabel))}`;
    case 'series': return `סדרת מספרים: ${figure.cells.map(number).join(', ')}`;
    case 'discs': return figure.discs.map(([a, b, c, m], i) => `עיגול ${i + 1}: למעלה ${number(a)}, משמאל ${number(b)}, מימין ${number(c)}, במרכז ${number(m)}`).join('. ');
    case 'pyramid': return `פירמידת מספרים, מלמעלה למטה. ${figure.rows.map((row, i) => `קומה ${i + 1}: ${row.map(number).join(', ')}`).join('. ')}`;
    case 'grid': return `טבלת מספרים, משמאל לימין. ${figure.rows.map((row, i) => `שורה ${i + 1}: ${row.map(number).join(', ')}`).join('. ')}`;
    case 'arrows': return `מסלולי חצים. ${figure.chains.map((c, i) => `מסלול ${i + 1}: ${c.nodes.map((v, n) => number(v) + (n < c.kinds.length ? `, ${ARROW[c.kinds[n]]}, ` : '')).join('')}`).join('. ')}`;
    default: throw new Error('bad figure ' + figure.k);
  }
}
export const ARROW = ['חץ רגיל', 'חץ כפול', 'חץ מנוקד'];
