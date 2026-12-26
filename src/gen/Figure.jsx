// Draws any figure of a generated riddle as flat inline SVG.
//   <Figure figure={item.figure} />                    the question, with "?" in the gap
//   <Figure figure={item.figure} reveal={answer} />    the same with the answer in the gap (a number, or the right option)
//   <Figure figure={item.options[i]} />                one answer option
// It fills the width of its parent, up to a sensible maximum. Colours are the CSS variables of the board theme (--ink, --paper,
// --mustard, --brick, --blush, --leaf, --mint), with the palette of DESIGN.md as fallback (leaf is sky blue, mint is light sky).
// Every difference that matters is also a difference in shape, stripes or line, never in colour alone. The three fills are paper,
// one flat colour and dark stripes on paper, so a new palette has to keep the flat colours clearly darker than the paper and lighter than the ink; figure.test.js
// measures that on the fallbacks and on src/tokens.css.
import { cellPrims, tilePrims } from './draw.js';
import { figureLabel } from './labels.js';

const C = {
  ink: 'var(--ink, #5A1F47)', paper: 'var(--paper, #FFFCF5)', mustard: 'var(--mustard, #E9AE2B)', brick: 'var(--brick, #D8432F)',
  blush: 'var(--blush, #F2939B)', leaf: 'var(--leaf, #4C9BE0)', mint: 'var(--mint, #B5D7F7)',
};
const WASH = { brick: C.blush, leaf: C.mint, mustard: C.mint }; // the frame behind a shape, always lighter than the shape's flat colour
const DASH = { stroke: C.ink, 'stroke-width': 4, 'stroke-dasharray': '9 8', 'stroke-linecap': 'round' };
const d = (points) => 'M' + points.map((p) => p.join(' ')).join('L');
const r1 = (v) => Math.round(v * 10) / 10;

// ---- shapes ---------------------------------------------------------------------------------------------------------------------
// slanted stripes inside a polygon or a circle, as one path (no pattern ids, so many figures can share a page)
function stripes(q) {
  const pts = q.t === 'c' ? Array.from({ length: 24 }, (_, i) => [q.x + q.r * Math.cos((i * Math.PI) / 12), q.y + q.r * Math.sin((i * Math.PI) / 12)]) : q.d;
  const sums = pts.map(([x, y]) => x + y);
  let path = '';
  for (let s = (Math.floor(Math.min(...sums) / q.h) + 0.5) * q.h; s < Math.max(...sums); s += q.h) {
    const on = [];
    pts.forEach((p, i) => {
      const n = pts[(i + 1) % pts.length];
      const [a, b] = [p[0] + p[1] - s, n[0] + n[1] - s];
      if (a > 0 !== b > 0) on.push([p[0] + ((n[0] - p[0]) * a) / (a - b), p[1] + ((n[1] - p[1]) * a) / (a - b)]);
    });
    on.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i + 1 < on.length; i += 2) path += `M${r1(on[i][0])} ${r1(on[i][1])}L${r1(on[i + 1][0])} ${r1(on[i + 1][1])}`;
  }
  return path;
}
function Prim({ q, tint }) {
  if (q.t === 'l') return <path d={d(q.d)} fill="none" stroke={C.ink} stroke-width={q.w} stroke-linecap="round" stroke-linejoin="round" />;
  const Tag = q.t === 'c' ? 'circle' : 'path';
  const geo = q.t === 'c' ? { cx: q.x, cy: q.y, r: q.r } : { d: d(q.d) + 'Z' };
  const line = q.w ? { stroke: C.ink, 'stroke-width': q.w, 'stroke-linejoin': 'round' } : {};
  if (q.f !== 'stripes') return <Tag {...geo} {...line} fill={{ white: C.paper, solid: C[tint], wash: WASH[tint], ink: C.ink }[q.f]} />;
  return <><Tag {...geo} fill={C.paper} /><path d={stripes(q)} stroke={C.ink} stroke-width={r1(q.h * 0.36)} fill="none" /><Tag {...geo} {...line} fill="none" /></>;
}
const Tile = ({ tile, tint }) => tilePrims(tile).map((q, i) => <Prim key={i} q={q} tint={tint} />);
const Cells = ({ list, w, size, tint }) => list.map((c, i) => c !== '?' && cellPrims(c, (i % w) * size, Math.floor(i / w) * size, size).map((q, n) => <Prim key={`${i}-${n}`} q={q} tint={tint} />));

const Mark = ({ x, y, size }) => <text x={x} y={y} dy="0.36em" text-anchor="middle" font-size={size} font-weight="800" fill={C.ink}>?</text>;
function Slot({ x, y, cell, tint, reveal, number }) {
  const open = cell === '?';
  const tile = open ? reveal?.tile : cell;
  const top = number ? 26 : 0;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="112" height={112 + top} rx="14" fill={open ? C.mustard : C.paper} fill-opacity={open && tile ? 0.35 : 1} stroke={C.ink} stroke-width="4" {...(open ? DASH : {})} />
      {number && <text x="56" y="19" dy="0.3em" text-anchor="middle" font-size="22" font-weight="700" fill={C.ink}>{number}</text>}
      <g transform={`translate(6 ${6 + top})`}>{tile ? <Tile tile={tile} tint={tint} /> : <Mark x={50} y={50} size={64} />}</g>
    </g>
  );
}

function table({ cells, tint }, reveal) {
  return { w: 364, h: 364, max: 340, body: cells.map((c, i) => <Slot key={i} x={2 + 124 * (i % 3)} y={2 + 124 * Math.floor(i / 3)} cell={c} tint={tint} reveal={reveal} />) };
}
function strip({ cells, tint }, reveal) {
  return { w: 364, h: 294, max: 360, body: cells.map((c, i) => <Slot key={i} number={i + 1} x={2 + 124 * (i % 3)} y={2 + 152 * Math.floor(i / 3)} cell={c} tint={tint} reveal={reveal} />) };
}
const SIZE = 60;
function carpet({ cells, w, h, tint }, reveal) {
  const hole = cells.indexOf('?');
  const [x, y] = [(hole % w) * SIZE, Math.floor(hole / w) * SIZE];
  return {
    w: w * SIZE + 12, h: h * SIZE + 12, max: 340,
    body: (
      <g transform="translate(6 6)">
        <Cells list={cells} w={w} size={SIZE} tint={tint} />
        {reveal ? <g transform={`translate(${x} ${y})`}><Cells list={reveal.cells} w={reveal.w} size={SIZE} tint={tint} /></g> : (
          <><rect x={x} y={y} width={2 * SIZE} height={2 * SIZE} fill={C.mustard} /><Mark x={x + SIZE} y={y + SIZE} size={72} /></>
        )}
        <rect x={x} y={y} width={2 * SIZE} height={2 * SIZE} fill="none" stroke={C.ink} stroke-width="5" />
        <rect x="-3" y="-3" width={w * SIZE + 6} height={h * SIZE + 6} rx="6" fill="none" stroke={C.ink} stroke-width="6" />
      </g>
    ),
  };
}
const single = ({ tile, tint }) => ({ w: 108, h: 108, max: 150, body: <g transform="translate(4 4)"><Tile tile={tile} tint={tint} /></g> });
const piece = ({ cells, w, h, tint }) => ({
  w: w * SIZE + 8, h: h * SIZE + 8, max: 150,
  body: <g transform="translate(4 4)"><Cells list={cells} w={w} size={SIZE} tint={tint} /><rect width={w * SIZE} height={h * SIZE} fill="none" stroke={C.ink} stroke-width="5" /></g>,
});

// ---- numbers -------------------------------------------------------------------------------------------------------------------
// one number in a box: '?' (dashed, mustard), null (an empty box) or a number
function Box({ x, y, w, h, v, fill, reveal, size = 24, round = 12 }) {
  const open = v === '?';
  const shown = open ? reveal ?? '?' : v;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={round} fill={open ? C.mustard : v === null ? C.paper : fill} stroke={C.ink} stroke-width="3" {...(open ? { 'stroke-dasharray': '7 6', 'stroke-width': 3.5 } : {})} />
      <Num v={shown} size={String(shown).length > 3 ? size - 4 : size} />
    </g>
  );
}
const Num = ({ x = 0, y = 0, v, size }) => v !== null && <text x={x} y={y} dy="0.36em" text-anchor="middle" font-size={size} font-weight="700" fill={C.ink}>{v}</text>;
const COLOURS = [C.paper, C.mint, C.paper, C.blush];

function series({ cells }, reveal) {
  const per = cells.length > 8 ? 5 : 4;
  const [w, row] = [per === 5 ? 54 : 64, 84];
  const pitch = (328 - w) / (per - 1);
  const at = (i) => [4 + w / 2 + pitch * (i % per), 30 + row * Math.floor(i / per)];
  const rows = Math.ceil(cells.length / per);
  let path = '';
  cells.forEach((_, i) => {
    const [x, y] = at(i);
    if (i % per === 0 && i) path += `V${y - row / 2}H${x}V${y}`; // down, back to the left, down
    else path += `${i ? 'L' : 'M'}${x} ${y}`;
  });
  return {
    w: 336, h: 60 + row * (rows - 1), max: 380,
    body: <><path d={path} fill="none" stroke={C.ink} stroke-width="4" stroke-linejoin="round" />{cells.map((v, i) => <Box key={i} x={at(i)[0]} y={at(i)[1]} w={w} h={54} v={v} reveal={reveal} fill={C.mint} size={per === 5 ? 23 : 25} />)}</>,
  };
}
const polar = (deg, r) => [r1(r * Math.sin((deg * Math.PI) / 180)), r1(-r * Math.cos((deg * Math.PI) / 180))];
function discs({ discs: list }, reveal) {
  const spots = [polar(0, 49), polar(240, 49), polar(120, 49), [0, 0]];
  const wedge = (mid) => `M0 0L${polar(mid - 60, 76).join(' ')}A76 76 0 0 1 ${polar(mid + 60, 76).join(' ')}Z`;
  return {
    w: 328, h: 328, max: 340,
    body: list.map((cells, i) => (
      <g key={i} transform={`translate(${81 + 166 * (i % 2)} ${81 + 166 * Math.floor(i / 2)})`}>
        {[0, 240, 120].map((mid, n) => <path key={mid} d={wedge(mid)} fill={[C.paper, C.mint, C.blush][n]} stroke={C.ink} stroke-width="3" stroke-linejoin="round" />)}
        <circle r="24" fill={C.paper} stroke={C.ink} stroke-width="3" />
        {cells.map((v, n) => (v === '?'
          ? <g key={n}><circle cx={spots[n][0]} cy={spots[n][1]} r={n === 3 ? 24 : 20} fill={C.mustard} stroke={C.ink} stroke-width="3" stroke-dasharray="7 6" /><Num x={spots[n][0]} y={spots[n][1]} v={reveal ?? '?'} size={24} /></g>
          : <Num key={n} x={spots[n][0]} y={spots[n][1]} v={v} size={24} />))}
      </g>
    )),
  };
}
function pyramid({ rows }, reveal) {
  return { w: 332, h: 224, max: 360, body: rows.flatMap((row, i) => row.map((v, j) => <Box key={`${i}-${j}`} x={166 + 82 * (j - i / 2)} y={28 + 56 * i} w={78} h={52} round={8} v={v} reveal={reveal} fill={COLOURS[i]} size={25} />)) };
}
function grid({ rows }, reveal) {
  return { w: 264, h: rows.length * 62 + 4, max: 280, body: rows.flatMap((row, i) => row.map((v, j) => <Box key={`${i}-${j}`} x={44 + 88 * j} y={33 + 62 * i} w={82} h={56} v={v} reveal={reveal} fill={COLOURS[j]} size={26} />)) };
}
// 0 one line · 1 two lines · 2 dots
function Arrow({ x, y, kind }) {
  const line = { fill: 'none', stroke: C.ink, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  return (
    <g transform={`translate(${x} ${y})`}>
      {kind === 0 && <path d="M-15 0H8" {...line} />}
      {kind === 1 && <path d="M-15-4.5H6M-15 4.5H6" {...line} stroke-width="3" />}
      {kind === 2 && [-13, -5, 3].map((c) => <circle key={c} cx={c} r="2.7" fill={C.ink} />)}
      <path d={kind === 1 ? 'M4-12L16 0L4 12' : 'M7-8L16 0L7 8Z'} {...line} fill={kind === 1 ? 'none' : C.ink} />
    </g>
  );
}
function arrows({ chains }, reveal) {
  return {
    w: 348, h: chains.length * 74 - 14, max: 380,
    body: chains.flatMap(({ nodes, kinds }, i) => [
      ...kinds.map((k, j) => <Arrow key={`a${i}-${j}`} x={76 + 98 * j} y={30 + 74 * i} kind={k} />),
      ...nodes.map((v, j) => <Box key={`n${i}-${j}`} x={27 + 98 * j} y={30 + 74 * i} w={50} h={50} round={25} v={v} reveal={reveal} fill={COLOURS[1 + (i % 2) * 2]} size={22} />),
    ]),
  };
}

const DRAW = { table, strip, carpet, tile: single, piece, series, discs, pyramid, grid, arrows };
export function Figure({ figure, reveal }) {
  const { w, h, max, body } = DRAW[figure.k](figure, reveal);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={figureLabel(figure)} style={`display:block;width:100%;max-width:${max}px;height:auto;margin-inline:auto;direction:ltr;font-family:inherit`}>
      {body}
    </svg>
  );
}
