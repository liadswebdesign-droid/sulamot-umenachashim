// The cast: hosts, their felt ball, the egg, the hatchlings and the visitors.
// Pictures live in public/art and are listed at build time (__ART__, vite.config.js), so a file that does not exist yet is
// never requested; its place is taken by the simple drawing here, and also when a file fails to load.
//   hosts/{m|f}-{idle|think|happy|laugh|wow|sleep}.webp · babies/baby-01…12.webp · optional: visitors/{cat|pigeon|turtle}.webp
import { createContext } from 'preact';
import { useContext, useState } from 'preact/hooks';

const HAVE = new Set(__ART__);
const url = (name) => `art/${name}`;
export const MOODS = ['idle', 'think', 'happy', 'laugh', 'wow', 'sleep'];
// in the order of the picture files
export const OUTFITS = ['chef', 'duck', 'detective', 'astronaut', 'gentleman', 'sleepy', 'phones', 'scarf', 'pirate', 'flowers', 'hero', 'graduate'];
const babyFile = (n) => `babies/baby-${String((n % OUTFITS.length) + 1).padStart(2, '0')}.webp`;

const asked = new Set();
function fetchArt(name) {
  if (!HAVE.has(name) || asked.has(name)) return;
  asked.add(name);
  new Image().src = url(name);
}
// The other faces of the host arrive after the first riddle is on screen, a hatchling shortly before it hatches.
// Until then the idle picture plays every mood, so the first screens stay light.
const dressed = new Set();
export const fetchHost = (who) => { MOODS.forEach((m) => fetchArt(`hosts/${who}-${m}.webp`)); dressed.add(who); };
export const fetchBaby = (n) => fetchArt(babyFile(n));

function Picture({ names, drawing, style }) {
  const [lost, setLost] = useState([]);
  const name = names.find((x) => HAVE.has(x) && !lost.includes(x));
  return name ? <img src={url(name)} alt="" decoding="sync" draggable={false} style={style} onError={() => setLost([...lost, name])} /> : drawing;
}

// Who hosts: the ball on the board, in the hints and in the celebrations is always the host's own.
export const HostCtx = createContext('m');

const INK = 'var(--ink)';
const line = { fill: 'none', stroke: INK, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
const shape = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
const stitch = { fill: 'none', stroke: 'var(--stitch)', 'stroke-width': 1.8, 'stroke-dasharray': '4 3.5', 'stroke-linecap': 'round' };

// two eyes, a button nose and a mouth around (0,0); k scales the whole face
function Face({ mood, k = 1, lashes = false }) {
  const eye = (x) => {
    if (mood === 'happy') return <path d={`M${x - 6} 0q6-9 12 0`} {...line} stroke-width="3.2" />;
    if (mood === 'laugh') return <path d={x < 0 ? `M${x - 5}-6l9 5-9 5` : `M${x + 5}-6l-9 5 9 5`} {...line} stroke-width="3.2" />;
    if (mood === 'sleep') return <path d={`M${x - 6}-2q6 7 12 0`} {...line} stroke-width="3.2" />;
    const [dx, dy] = mood === 'think' ? [2.4, -3.4] : [0, 0.6];
    return (
      <g class="blink">
        <circle cx={x} cy="-3" r={mood === 'wow' ? 10.5 : 9} fill="var(--white)" />
        <circle cx={x + dx} cy={-3 + dy} r={mood === 'wow' ? 4 : 5} fill={INK} />
        <circle cx={x + dx + 1.8} cy={-5 + dy} r="1.7" fill="var(--white)" />
        {lashes && <path d={x < 0 ? `M${x - 8}-9l-4-3M${x - 4}-12l-3-4` : `M${x + 8}-9l4-3M${x + 4}-12l3-4`} {...line} stroke-width="2.4" />}
      </g>
    );
  };
  const mouth = {
    idle: <path d="M-7 13q7 6 14 0" {...line} stroke-width="3" />,
    think: <path d="M-4 16q4-2.5 8-.5" {...line} stroke-width="3" />,
    happy: <path d="M-8 12q8 13 16 0Z" fill={INK} />,
    laugh: <path d="M-10 11q10 18 20 0Z" fill={INK} />,
    wow: <ellipse cx="0" cy="17" rx="5" ry="6.5" fill={INK} />,
    sleep: <ellipse cx="0" cy="15" rx="3" ry="2.5" fill={INK} />,
  }[mood];
  return (
    <g transform={`scale(${k})`}>
      <circle cx="-22" cy="9" r="5.5" fill="var(--blush)" /><circle cx="22" cy="9" r="5.5" fill="var(--blush)" />
      {eye(-11)}{eye(11)}{mouth}
      <circle cx="0" cy="6" r="4" fill="var(--brick)" />
      {mood === 'think' && <path d="M5-17q7-4 12 1" {...line} stroke-width="3" />}
    </g>
  );
}

const CURVE = 'M44 58C44 18 108 14 110 58c2 34-38 30-38 62';
const arm = (d, color) => <path d={d} fill="none" stroke={color} stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />;

function Him({ mood }) {
  return (
    <>
      {arm('M100 82c14 4 20 14 10 22', 'var(--host-m)')}
      <path d={CURVE} {...line} stroke="var(--host-m)" stroke-width="30" />
      <path d={CURVE} fill="none" stroke="var(--host-m-mark)" stroke-width="30" stroke-dasharray="12 13" stroke-dashoffset="-46" />
      {arm('M26 88c-14 14-26 8-30-4', 'var(--host-m)')}
      <ellipse cx="42" cy="60" rx="37" ry="31" fill="var(--host-m)" />
      <ellipse cx="42" cy="60" rx="33.500" ry="27.500" {...stitch} />
      <g transform="translate(42 60)"><Face mood={mood} /></g>
      <path d="M20 33q7-6 14-2M52 31q7-3 13 3" {...line} stroke="var(--host-m-mark)" stroke-width="4.500" />
      <path d="M44 96l-19-9v19ZM44 96l19-9v19Z" fill="var(--ink)" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" /><circle cx="44" cy="96" r="5" fill="var(--ink)" stroke="var(--stitch)" stroke-width="1.500" />
      <g transform="translate(55 124) scale(.34)"><BallDrawing who="m" /></g>
    </>
  );
}
function Her({ mood }) {
  return (
    <>
      {arm('M100 82c14 4 20 14 10 22', 'var(--host-f)')}
      <path d={CURVE} {...line} stroke="var(--host-f)" stroke-width="30" />
      {[[78, 29], [101, 38], [110, 62], [100, 84], [80, 98], [73, 120]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill="var(--host-f-mark)" />)}
      <g fill="var(--host-f-hair)"><circle cx="8" cy="46" r="13" /><circle cx="14" cy="28" r="14" /><circle cx="32" cy="16" r="15" /><circle cx="54" cy="16" r="14" /><circle cx="70" cy="28" r="12" /></g>
      <path d="M14 34a7 7 0 1 1 6-6M34 22a8 8 0 1 1 7-7M54 22a7 7 0 1 1 6-7" {...stitch} />
      {arm('M26 86c-18 6-24 20-10 26', 'var(--host-f)')}
      <ellipse cx="42" cy="62" rx="36" ry="30" fill="var(--host-f)" />
      <ellipse cx="42" cy="62" rx="32.500" ry="26.500" {...stitch} />
      <g transform="translate(42 62)"><Face mood={mood} lashes /></g>
      <g transform="translate(55 124) scale(.34)"><BallDrawing who="f" /></g>
    </>
  );
}
function BallDrawing({ who }) {
  return who === 'f' ? (
    <>
      <circle cx="50" cy="50" r="46" fill="var(--host-f)" />
      <g fill="var(--host-f-mark)"><circle cx="30" cy="30" r="12" /><circle cx="70" cy="26" r="9" /><circle cx="56" cy="60" r="13" /><circle cx="20" cy="62" r="7.500" /><circle cx="84" cy="56" r="7" /><circle cx="38" cy="86" r="7" /></g>
      <circle cx="50" cy="50" r="41" {...stitch} stroke-width="3" stroke-dasharray="7 6" />
    </>
  ) : (
    <>
      <circle cx="50" cy="50" r="46" fill="var(--host-m)" />
      <path d="M19 16C38 7 62 7 81 16 90 25 88 27 85 27 62 19 38 19 15 27 12 27 10 25 19 16ZM5 41q45 14 90 0 3 9 0 20-45 14-90 0-3-10 0-20ZM17 82q33 10 66 0-14 14-33 14t-33-14Z" fill="var(--host-m-mark)" />
      <circle cx="50" cy="50" r="41" {...stitch} stroke-width="3" stroke-dasharray="7 6" />
    </>
  );
}

export function Host({ who, mood = 'idle', size = 90, label }) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' };
  const drawing = (
    <svg viewBox="-18 -4 160 164" aria-hidden="true">
      {who === 'f' ? <Her mood={mood} /> : <Him mood={mood} />}
      {mood === 'sleep' && <path class="zzz" d="M88-2h12L88 10h12M108-2h8l-8 8h8" {...line} stroke-width="3" />}
    </svg>
  );
  return (
    <span class={`host host-${who} mood-${mood}`} style={{ '--size': `${size}px` }} {...a11y}>
      <Picture key={who} names={[dressed.has(who) && `hosts/${who}-${mood}.webp`, `hosts/${who}-idle.webp`]} drawing={drawing} />
    </span>
  );
}

// The host's felt ball: it brings every riddle, hides the hints and stands on the board. It is cut out of the idle picture
// (640 x 640), where the ball stands apart at the bottom: [left, top, size].
const CUT = { f: [219, 505, 138], m: [201, 498, 146] };
export function Ball({ size = 40, who }) {
  const mine = useContext(HostCtx);
  const h = who || mine;
  const [x, y, d] = CUT[h];
  const cut = { width: `${64000 / d}%`, left: `${(-x * 100) / d}%`, top: `${(-y * 100) / d}%` };
  return (
    <span class="ball" style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true">
      <Picture key={h} names={[`hosts/${h}-idle.webp`]} style={cut} drawing={<svg viewBox="0 0 100 100"><BallDrawing who={h} /></svg>} />
    </span>
  );
}

export function Egg({ size = 46, cracks = 0 }) {
  return (
    <svg class="egg" width={size} height={size} viewBox="0 0 60 64" aria-hidden="true">
      <path d="M30 4c14 0 23 20 23 34S43 60 30 60 7 52 7 38 16 4 30 4Z" fill="var(--egg)" stroke="var(--brown)" stroke-width="2" />
      <path d="M8 34q22 9 44 0c1 5 1 9-1 13q-21 9-42 0c-2-4-2-8-1-13Z" fill="var(--sq2)" />
      <circle cx="22" cy="20" r="4" fill="var(--sq1)" /><circle cx="37" cy="24" r="4.500" fill="var(--sq3)" /><circle cx="29" cy="42" r="4.500" fill="var(--sq4)" />
      <path d="M30 7.500c11.500 0 19.500 18 19.500 30.500S41 56.500 30 56.500 10.500 50 10.500 38 18.500 7.500 30 7.500Z" {...stitch} stroke="var(--stitch-dark)" stroke-width="1.300" stroke-dasharray="3 2.600" />
      {cracks > 0 && <path d="M30 4l-4 10 7 5-6 8" {...line} stroke-width="2.600" />}
      {cracks > 1 && <path d="M7 37l9-3 5 6 8-6 7 6 8-7 9 4" {...line} stroke-width="2.600" />}
    </svg>
  );
}

const SKIN = ['var(--mustard-light)', 'var(--blush)', 'var(--sky-light)', 'var(--mustard)', 'var(--blush-light)'];

// The n-th snake to hatch (0-based). After every outfit has been worn, they start over.
export const outfitOf = (n) => OUTFITS[n % OUTFITS.length];
export function Baby({ n, size = 90, mood = 'happy' }) {
  const skin = SKIN[(n + Math.floor(n / OUTFITS.length)) % SKIN.length];
  const drawing = (
    <svg viewBox="4 -22 92 124">
      <path d="M84 88c10-4 8-16 2-15" {...line} stroke={skin} stroke-width="8" />
      <ellipse cx="50" cy="86" rx="37" ry="13" fill={skin} /><ellipse cx="50" cy="86" rx="33" ry="9.500" {...stitch} />
      <ellipse cx="50" cy="73" rx="28" ry="12" fill={skin} /><path d="M24 76q26 14 52 0" {...stitch} />
      <ellipse cx="50" cy="42" rx="33" ry="27" fill={skin} /><ellipse cx="50" cy="42" rx="29.500" ry="23.500" {...stitch} />
      <g transform="translate(50 42)"><Face mood={mood} k={0.86} /></g>
    </svg>
  );
  return <span class="baby" style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true"><Picture key={n} names={[babyFile(n)]} drawing={drawing} /></span>;
}

const VISIT = {
  cat: <><path d="M92 74c16 2 14-22 6-26" {...line} stroke="var(--brown)" stroke-width="7" /><path d="M34 92c-4-24 6-38 30-38s34 14 30 38Z" fill="var(--mustard)" /><path d="M18 14l16 10h16l16-10 2 32c0 26-52 26-52 0Z" fill="var(--mustard-light)" /><path d="M38 24v8M44 24v8M50 24v8M66 60l6 8M78 62l4 9" {...line} stroke="var(--brown)" stroke-width="3.5" /><circle cx="32" cy="44" r="4" fill={INK} /><circle cx="54" cy="44" r="4" fill={INK} /><circle cx="43" cy="50" r="3.500" fill="var(--brick)" /><path d="M37 56q6 5 12 0M20 50l-10-2M20 55l-10 3M66 50l10-2" {...line} stroke-width="2.4" /></>,
  pigeon: <><path d="M40 90l-4 8M56 90l4 8" {...line} stroke="var(--brick)" stroke-width="4" /><path d="M22 40C18 14 52 10 54 38c18 4 38 14 44 32-20 26-70 28-74-4-1-10-1-18-2-26Z" fill="var(--sky-light)" /><path d="M50 58c12-4 28 0 38 10-14 10-34 8-38-10Z" fill="var(--sky)" /><path d="M22 38L6 44l16 6" fill="var(--mustard)" /><circle cx="36" cy="34" r="4" fill={INK} /><path d="M30 66q14 20 44 14" {...stitch} /></>,
  turtle: <><path d="M30 84v11M72 84v11" {...line} stroke="var(--blush)" stroke-width="12" /><circle cx="18" cy="58" r="15" fill="var(--blush)" /><path d="M26 82c0-46 66-46 68 0Z" fill="var(--sky)" /><path d="M48 80l6-18h14l8 18M54 62l-6-9M68 62l8-8" {...stitch} stroke-width="2.600" /><circle cx="14" cy="55" r="3.500" fill={INK} /><path d="M9 64q5 3 9 0" {...line} stroke-width="2.6" /></>,
};
export const VISITORS = Object.keys(VISIT);
export function Visitor({ id, size = 84 }) {
  return <span class="visit-art" style={{ width: `${size}px`, height: `${size}px` }}><Picture names={[`visitors/${id}.webp`]} drawing={<svg viewBox="0 0 108 104" aria-hidden="true">{VISIT[id]}</svg>} /></span>;
}
