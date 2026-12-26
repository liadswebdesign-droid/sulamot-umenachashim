// The board, sewn from felt patches, and what happens on it: a hop, a ladder of thread and buttons, or a felt snake. Animated with transforms only; the ball's real place is
// always in its style, so a skipped or blocked animation still ends in the right square.
import { useLayoutEffect, useRef } from 'preact/hooks';
import { cellAt, COLS, ROWS, SIZE, themeOf } from '../lib/board.js';
import { calm } from '../lib/motion.js';
import { range } from '../lib/util.js';
import { t } from '../texts.js';
import { Ball, Egg } from './Art.jsx';

// centre of a square in board units: 100 x 64 per square, x from the left
const W = 100;
const H = 64;
const at = (pos) => { const { row, col } = cellAt(pos); return [(COLS - col - 0.5) * W, (ROWS - row - 0.5) * H]; };
const place = ([x, y]) => `translate(${(x / (COLS * W)) * 100}%, ${(y / (ROWS * H)) * 100}%)`; // of the pawn's layer, which is as large as the board

// little felt cut-outs sewn on some squares, two per theme: [path, colour]
const PRINTS = {
  living: [['M8 32h16M16 32V17M8 17l4-11h8l4 11Z', 'brick'], ['M5 19c0-6 7-6 7 0v3h10v-3c0-6 7-6 7 0v9H5ZM9 28v4M25 28v4', 'sky']],
  garden: [['M17 34V19M17 30c-7 0-8-4-8-6 5 0 8 2 8 6M17 19c-4 4-9 0-7-4-5-1-4-8 1-7 1-5 9-5 10 0 5-1 7 6 2 7 2 5-3 8-6 4Z', 'brick'], ['M17 9v20M16 17C8 5 1 10 5 17c-4 7 4 12 11 3M18 17C26 5 33 10 29 17c4 7-4 12-11 3M17 9l-3-4M17 9l3-4', 'sky']],
  sea: [['M4 18c6-10 15-10 20 0-5 10-14 10-20 0ZM24 18l7-7v14ZM10 16h.1', 'brick'], ['M4 24h26l-5 8H9ZM16 24V5l11 15H16', 'mustard']],
  desert: [['M16 33V8M16 22c-9 0-9-4-9-9M16 27c9 0 9-4 9-10', 'plant'], ['M3 29c4-14 9-14 12-6 3-11 9-11 16 6Z', 'mustard']],
  market: [['M4 13c2 22 24 22 26 0ZM11 19h.1M17 23h.1M23 19h.1', 'blush'], ['M17 11c-10-4-14 4-11 12 2 9 8 10 11 7 3 3 9 2 11-7 3-8-1-16-11-12ZM17 11c0-4 2-6 5-7', 'brick']],
};
const PRINT_ON = { 3: 0, 6: 1, 9: 0, 12: 1, 15: 0, 17: 1 };
const COLOR = (pos) => { const { row, col } = cellAt(pos); return 1 + ((col + row * 3) % 4); };

// a ladder of thread: two twisted rails, a stitch for every rung, and a button where they meet
function Ladder({ a: [x1, y1], b: [x2, y2] }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
  const side = (d, s) => [x1 + ux * d - uy * 13 * s, y1 + uy * d + ux * 13 * s];
  const n = Math.max(2, Math.round((len - 20) / 27));
  const rungs = range(n + 1).map((i) => 10 + ((len - 20) * i) / n);
  const rail = [1, -1].map((s) => `M${side(-6, s)}L${side(len + 6, s)}`).join('');
  return (
    <g class="ladder">
      <path d={rail} class="drop" transform="translate(0 4)" />
      <path d={rungs.map((d) => `M${side(d, 1)}L${side(d, -1)}`).join('')} class="rung" />
      <path d={rail} class="rail" /><path d={rail} class="twist" />
      {rungs.flatMap((d, i) => [1, -1].map((s) => { const [x, y] = side(d, s); return <g key={`${i}${s}`} transform={`translate(${x} ${y})`}><circle r="6.5" fill={`var(--bit${1 + ((i * 2 + (s > 0 ? 1 : 0)) % 5)})`} /><circle r="4.3" class="rim" /><circle cx="-1.6" r="1" class="hole" /><circle cx="1.6" r="1" class="hole" /></g>; }))}
    </g>
  );
}
// a wavy line between two squares, as points: the snake's body and the pawn's way down
function wave([x1, y1], [x2, y2], n = 24) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [nx, ny] = [-(y2 - y1) / len, (x2 - x1) / len];
  return range(n + 1).map((i) => { const p = i / n; const s = Math.sin(p * Math.PI * 2) * 17; return [x1 + (x2 - x1) * p + nx * s, y1 + (y2 - y1) * p + ny * s]; });
}

// move = { from, to, kind: 'hop' | 'ladder' | 'snake' }; `party` = the running celebration (two of them play on the squares)
export function Board({ n, pos, golden, gold, move, party, onDone }) {
  const pawn = useRef(null);
  const theme = themeOf(n);
  const from = move && move.from !== move.to ? at(move.from) : null;
  const to = at(pos);

  useLayoutEffect(() => {
    if (!from || calm() || !pawn.current.animate) { onDone?.(); return undefined; }
    const hold = move.kind === 'hop' ? 0 : move.kind === 'ladder' ? 0.3 : 0.35; // first the ladder or the snake arrives
    const mid = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 40];
    const path = {
      hop: [{ transform: place(from), easing: 'cubic-bezier(.23,1,.32,1)' }, { transform: place(mid), offset: 0.5, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: place(to), offset: 0.85 }, { transform: place(to) }],
      ladder: [{ transform: place(from) }, { transform: place(from), offset: hold }, { transform: place(to) }],
      snake: [{ transform: place(from) }, ...wave(from, to).map((p, i, l) => ({ transform: place(p), offset: hold + ((1 - hold) * i) / (l.length - 1) }))],
    }[move.kind];
    const timing = { duration: { hop: 460, ladder: 1050, snake: 1150 }[move.kind], delay: move.kind === 'hop' ? 120 : 0, fill: 'backwards' };
    // the ball itself: squashed by a hop, rolling down a snake
    const own = { hop: [{ transform: 'scale(1.15,.8)' }, { transform: 'scale(.94,1.1) rotate(-60deg)', offset: 0.5 }, { transform: 'scale(1.15,.82)', offset: 0.85 }, { transform: 'none' }],
      ladder: [{ transform: 'none' }, { transform: 'none', offset: hold }, ...[0, 1, 2, 3, 4].map((i) => ({ transform: `rotate(${i % 2 ? 9 : -9}deg)`, offset: hold + 0.13 * i })), { transform: 'none' }],
      snake: [{ transform: 'none' }, { transform: 'none', offset: hold }, { transform: 'rotate(720deg)' }] }[move.kind];
    const inner = pawn.current.firstElementChild.animate(own, timing);
    const a = pawn.current.animate(path, timing);
    a.onfinish = () => onDone?.();
    return () => { a.onfinish = null; a.cancel(); inner.cancel(); };
  }, []);

  const snake = from && move.kind === 'snake' && wave(from, to).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L');
  return (
    <div class={`board ${party ? `party-${party}` : ''}`} data-theme={theme} role="img" aria-label={t('nest.board', { theme: t(`theme.${theme}`), n: pos })}>
      <div class="squares" aria-hidden="true">
        {range(SIZE).map((i) => {
          const p = i + 1;
          const { row, col } = cellAt(p);
          const print = PRINTS[theme][PRINT_ON[p]];
          const isGold = p === golden && gold !== 'hidden';
          return (
            <div key={p} class={`sq c${COLOR(p)} ${isGold ? `gold ${gold}` : ''}`} style={{ gridRow: ROWS - row, gridColumn: col + 1, '--i': i }}>
              <span class="sq-n">{p}</span>
              {p === SIZE ? <Egg size={42} /> : print && !isGold && <svg class={`print of-${print[1]}`} viewBox="0 0 34 38"><path d={print[0]} fill={`var(--${print[1]})`} /></svg>}
              {isGold && <svg class="print star" viewBox="0 0 34 38"><path d="M17 4l4 9 10 1-7.500 6.500 2.200 9.500L17 25l-8.700 5 2.200-9.500L3 14l10-1Z" /></svg>}
            </div>
          );
        })}
      </div>
      <svg class="over" viewBox={`0 0 ${COLS * W} ${ROWS * H}`} preserveAspectRatio="none" aria-hidden="true">
        {from && move.kind === 'ladder' && <Ladder a={from} b={to} />}
        {snake && (
          <g class="snake">
            <path d={`M${snake}`} class="drop" transform="translate(0 5)" />
            <path d={`M${snake}`} class="skin" pathLength="1" /><path d={`M${snake}`} class="seam" /><path d={`M${snake}`} class="skin in" pathLength="1" /><path d={`M${snake}`} class="spots" />
            <g transform={`translate(${from[0]} ${from[1]})`} class="snake-head">
              <ellipse cy="4" rx="27" ry="21" class="drop" /><ellipse rx="27" ry="21" class="face" /><ellipse rx="24" ry="18" class="seam" />
              <circle cx="-17" cy="6" r="4.5" class="cheek" /><circle cx="17" cy="6" r="4.5" class="cheek" /><circle cx="-9" cy="-4" r="7.5" class="w" /><circle cx="9" cy="-4" r="7.5" class="w" /><circle cx="-7" cy="-3" r="3.6" class="i" /><circle cx="11" cy="-3" r="3.6" class="i" /><path d="M-9 8q9 11 18 0Z" class="m" /><circle cy="4" r="3.4" class="nose" />
            </g>
          </g>
        )}
      </svg>
      <div class="felt" aria-hidden="true" />
      <div class="pawn" ref={pawn} style={{ transform: place(to) }} aria-hidden="true"><span class="pawn-in"><Ball size={38} /></span></div>
    </div>
  );
}
