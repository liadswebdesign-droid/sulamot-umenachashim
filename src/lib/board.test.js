import { expect, it } from 'vitest';
import { cellAt, climb, COLS, newBoard, ROWS, SIZE, slide, themeOf, THEMES } from './board.js';

const at = (pos, more = {}) => ({ n: 0, pos, golden: 10, gold: 'hidden', ...more });

it('snakes upwards, neighbours always touch', () => {
  const seen = new Set();
  for (let p = 1; p <= SIZE; p++) {
    const a = cellAt(p);
    expect(a.row < ROWS && a.col < COLS).toBe(true);
    seen.add(`${a.row},${a.col}`);
    if (p > 1) { const b = cellAt(p - 1); expect(Math.abs(a.row - b.row) + Math.abs(a.col - b.col)).toBe(1); }
  }
  expect(seen.size).toBe(SIZE);
});
it('climbs, finishes on the last square, never beyond', () => {
  expect(climb(at(4), 1)).toMatchObject({ from: 4, to: 5, finished: false, gold: false });
  expect(climb(at(18), 3)).toMatchObject({ to: SIZE, finished: true });
});
it('uncovers the golden square once, also when jumping over it', () => {
  expect(climb(at(9), 1)).toMatchObject({ gold: true, board: { gold: 'pending' } });
  expect(climb(at(8), 3)).toMatchObject({ gold: true });
  expect(climb(at(9, { gold: 'done' }), 1)).toMatchObject({ gold: false, board: { gold: 'done' } });
});
it('slides two squares, never below the first', () => {
  expect(slide(at(7))).toMatchObject({ from: 7, to: 5 });
  expect(slide(at(2)).to).toBe(1);
  expect(slide(at(1)).to).toBe(1);
});
it('hides the golden square between 8 and 14 and turns the themes', () => {
  expect(newBoard(2, () => 0).golden).toBe(8);
  expect(newBoard(2, () => 0.999).golden).toBe(14);
  expect(themeOf(THEMES.length)).toBe(THEMES[0]);
});
