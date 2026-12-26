// For tests only: the real riddles with the real generator, and small made-up ones.
import fs from 'node:fs';
import { loadGenerator } from '../gen-adapter.js';
import { makeLibrary } from './library.js';

const DIR = new URL('../../content/', import.meta.url);
export const WRITTEN = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(fs.readFileSync(new URL(f, DIR), 'utf8')));
export const realLib = async () => makeLibrary(WRITTEN, await loadGenerator());
// a small written riddle
let n = 0;
export const make = (kind, type, more = {}) => ({ id: `x-${++n}`, kind, type, level: 1, prompt: 'p', answerType: 'choice', options: ['א', 'ב', 'ג'], answer: 0, hints: ['1', '2'], explain: 'e', ...more });
