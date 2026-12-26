// The celebrations. Decoration only: it never catches a tap and never holds up the next button.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { calm } from '../lib/motion.js';
import { play } from '../lib/sound.js';
import { pick, range } from '../lib/util.js';
import { STAMPS } from '../texts.js';
import { Baby, Ball } from './Art.jsx';

const rnd = Math.random;
const between = (a, b) => a + rnd() * (b - a);
const TUNE = { marbles: 'rain' };

function Confetti({ n }) {
  const bits = useMemo(() => range(n).map(() => {
    const a = between(-Math.PI, 0);
    const far = between(90, 260);
    return { '--dx': `${Math.cos(a) * far}px`, '--up': `${Math.sin(a) * far}px`, '--dy': `${between(160, 420)}px`, '--r': `${between(-540, 540)}deg`, '--d': `${between(0, 0.12)}s`, '--c': `var(--bit${1 + Math.floor(rnd() * 5)})`, '--w': `${between(7, 13)}px` };
  }), []);
  return <div class="p-confetti">{bits.map((s, i) => <i key={i} class={['sewn', '', 'thread'][i % 3]} style={s} />)}</div>;
}
function Marbles({ n }) {
  const bits = useMemo(() => range(n).map((i) => ({ '--x': `${between(4, 90)}%`, '--d': `${(i / n) * 0.45}s`, '--c': `var(--bit${1 + (i % 5)})`, '--s': `${between(20, 38)}px`, '--roll': `${between(-70, 70)}px` })), []);
  return <div class="p-marbles">{bits.map((s, i) => <i key={i} class="sewn" style={s} />)}</div>;
}
const Stamp = () => { const word = useMemo(() => pick(STAMPS, rnd), []); return <div class="p-stamp"><b>{word}</b></div>; };
const Flip = () => <div class="p-flip"><b class="q">?</b><b class="e">!</b></div>;
const Parade = ({ n }) => <div class="p-parade">{range(n).map((i) => <span key={i} style={{ '--d': `${i * 0.09}s`, '--i': i }}><Baby n={Math.floor(rnd() * 12)} size={74} /></span>)}</div>;
function Bounce({ n }) {
  const bits = useMemo(() => range(n).map((i) => ({ '--a': `${(360 / n) * i}deg`, '--c': `var(--bit${1 + (i % 5)})`, '--far': `${between(90, 170)}px` })), []);
  return <div class="p-bounce"><Ball size={120} />{bits.map((s, i) => <i key={i} class="sewn" style={s} />)}</div>;
}

export function Party({ name, power }) {
  const [on, setOn] = useState(true);
  const still = calm();
  useEffect(() => {
    if (!name) return undefined;
    play(TUNE[name] || name);
    const id = setTimeout(() => setOn(false), still ? 1400 : 1900);
    return () => clearTimeout(id);
  }, []);
  if (!name || !on) return null;
  if (still) return <div class="party still" aria-hidden="true"><Stamp /></div>;
  const body = {
    confetti: <Confetti n={16 + power * 12} />,
    marbles: <Marbles n={7 + power * 5} />,
    stamp: <Stamp />,
    flip: <Flip />,
    parade: <Parade n={2 + power} />,
    wave: null, // plays on the squares of the board
    disco: null,
    bounce: <Bounce n={8 + power * 4} />,
  }[name];
  return <div class="party" aria-hidden="true">{body}{power >= 3 && name !== 'confetti' && <Confetti n={26} />}</div>;
}
