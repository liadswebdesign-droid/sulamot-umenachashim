// generate(code, level, seed) → a riddle in the CONTRACT.md shape plus `figure`. The same three values always give the same riddle.
import { NUMBERS } from './numbers.js';
import { SHAPES } from './shapes.js';

export const SHAPE_CODES = Object.keys(SHAPES);
export const NUMBER_CODES = Object.keys(NUMBERS);
export const CODES = [...SHAPE_CODES, ...NUMBER_CODES];
export const LEVELS = [1, 2, 3];

export function generate(code, level, seed) {
  const make = SHAPES[code] || NUMBERS[code];
  if (!make || !LEVELS.includes(level) || !Number.isInteger(seed)) throw new Error(`generate: bad arguments ${code}, ${level}, ${seed}`);
  return make(level, seed);
}
