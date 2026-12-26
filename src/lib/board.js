// The board: 20 squares, 4 across, snaking upwards from the bottom right corner. The egg waits on square 20.
export const SIZE = 20;
export const COLS = 4;
export const ROWS = SIZE / COLS;
export const THEMES = ['living', 'garden', 'sea', 'desert', 'market'];
export const LADDER = 3;
export const SLIDE = 2;

export const newBoard = (n, rnd) => ({ n, pos: 1, golden: 8 + Math.floor(rnd() * 7), gold: 'hidden' }); // golden: 8..14
export const themeOf = (n) => THEMES[n % THEMES.length];

// Column counted from the RIGHT edge, row from the BOTTOM.
export function cellAt(pos) {
  const row = Math.floor((pos - 1) / COLS);
  const c = (pos - 1) % COLS;
  return { row, col: row % 2 ? COLS - 1 - c : c };
}

// Forward by `steps`. Reaching or passing the hidden golden square uncovers it.
export function climb(board, steps) {
  const from = board.pos;
  const to = Math.min(SIZE, from + steps);
  const finished = to === SIZE;
  const gold = board.gold === 'hidden' && !finished && from < board.golden && to >= board.golden;
  return { board: { ...board, pos: to, gold: gold ? 'pending' : board.gold }, from, to, finished, gold };
}
export function slide(board) {
  const to = Math.max(1, board.pos - SLIDE);
  return { board: { ...board, pos: to }, from: board.pos, to };
}
