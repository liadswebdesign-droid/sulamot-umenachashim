// Which celebration comes now: never the same one twice in a row.
import { pick } from './util.js';

export const PARTIES = ['confetti', 'marbles', 'stamp', 'flip', 'parade', 'wave', 'disco', 'bounce'];
export const pickParty = (last, rnd = Math.random) => pick(PARTIES.filter((p) => p !== last), rnd);

// 1 = a quiet solve … 3 = level 3, a first try in a long row, a golden riddle or a hatching
export function partyPower(ev) {
  let p = 1;
  if (ev.clean) p += 0.5;
  if (ev.combo >= 3) p += 0.5;
  if (ev.combo >= 6) p += 0.5;
  if (ev.level === 3 || ev.golden) p += 1;
  if (ev.hatch) p = 3;
  return Math.min(3, Math.floor(p));
}
