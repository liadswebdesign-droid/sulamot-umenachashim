// All sounds are made here with WebAudio: no files, no network. Short, round and a little silly, like a toy box.
// One switch silences sounds and vibration together. Browsers keep audio locked until the first touch.
// Phone speakers play almost nothing below about 500 Hz: a sound that matters has its body above that.
let ctx = null;
let out = null;
let on = true;

export const NAMES = () => Object.keys(TUNES);
export const setSound = (v) => { on = v; };

function audio() {
  if (ctx) return ctx;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  try {
    ctx = new C();
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 6000;
    const squash = ctx.createDynamicsCompressor(); // many marbles at once must not crackle
    out = ctx.createGain();
    out.gain.value = 0.8;
    out.connect(soft).connect(squash).connect(ctx.destination);
    ctx.onstatechange = flush;
  } catch {
    ctx = null;
  }
  return ctx;
}

// A sound asked for while the audio is still waking up is kept and played as soon as it runs, unless that takes so long
// that it would no longer belong to the tap.
const LATE_MS = 700;
let waiting = null;
function flush() {
  if (!waiting || !ctx || ctx.state !== 'running') return;
  const { name, arg, at } = waiting;
  waiting = null;
  if (on && performance.now() - at < LATE_MS) run(name, arg);
}
function wake() {
  const c = on && audio();
  if (!c || c.state === 'running') return; // else 'suspended', or 'interrupted' after a phone call
  try {
    Promise.resolve(c.resume()).then(flush, () => {});
  } catch {
    /* the next touch tries again */
  }
}
// An iPhone counts only the finger going up or the click as a touch, Android also the finger going down.
export function initSound() {
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, wake, { capture: true, passive: true });
}

// one note; `to` glides the pitch
function note(f, at, dur, gain, { type = 'triangle', to = 0, attack = 0.006 } = {}) {
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(out);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}
function hiss(at, dur, gain, from, to, q = 1.4) {
  const t0 = ctx.currentTime + at;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = q;
  bp.frequency.setValueAtTime(from, t0);
  bp.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp).connect(g).connect(out);
  src.start(t0);
}
const step = (n) => 392 * 2 ** (n / 12); // semitones above G4
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const wood = (at, f = 900, gain = 0.16) => { note(f, at, 0.07, gain, { type: 'sine', to: f * 0.6 }); note(f * 2.7, at, 0.03, gain * 0.35, { type: 'square', to: f * 1.6 }); };
const clink = (at, f = 2100, gain = 0.07) => { note(f, at, 0.16, gain, { type: 'sine' }); note(f * 1.52, at, 0.1, gain * 0.5, { type: 'sine' }); };
const ha = (at, f) => { note(f, at, 0.12, 0.12, { type: 'sawtooth', to: f * 0.72, attack: 0.015 }); hiss(at, 0.07, 0.05, 1500, 900); };

const TUNES = {
  tap: () => wood(0, 1000, 0.24),
  key: () => wood(0, 1250, 0.17),
  hop: () => { note(330, 0, 0.13, 0.14, { type: 'sine', to: 620 }); wood(0.2, 620, 0.16); },
  wrong: () => { note(740, 0, 0.16, 0.13, { to: 622, attack: 0.02 }); note(587, 0.15, 0.28, 0.14, { to: 494, attack: 0.02 }); }, // "wah-wah"
  almost: () => { note(440, 0, 0.12, 0.1); note(494, 0.12, 0.2, 0.1); },
  hint: () => { hiss(0, 0.5, 0.05, 700, 3800, 5); [0, 4, 9].forEach((n, i) => note(step(n + 12), 0.1 + i * 0.09, 0.4, 0.045, { type: 'sine' })); },
  // the answer is shown: a curtain going up, friendly but not a victory
  reveal: () => { hiss(0, 0.22, 0.05, 900, 3000, 3); [0, 5, 7].forEach((n, i) => note(step(n + 9), 0.06 + i * 0.1, 0.32, 0.08, { type: 'sine' })); },
  // a solve: a little run that starts higher the longer the row in hand
  right: (combo = 1) => {
    const base = Math.min(combo - 1, 5) * 2;
    [0, 4, 7, 12].forEach((n, i) => note(step(n + base), i * 0.075, 0.3, 0.11));
    note(step(16 + base), 0.3, 0.55, 0.08);
  },
  big: (combo = 1) => {
    const base = Math.min(combo - 1, 5);
    [0, 0, 0, 5].forEach((n, i) => note(step(n + base), [0, 0.12, 0.24, 0.36][i], 0.26, 0.12, { type: 'square' }));
    [5, 9, 12, 17].forEach((n) => note(step(n + base), 0.4, 0.9, 0.06));
    [0, 1, 2, 3, 4, 5].forEach((i) => clink(0.5 + i * 0.06, 1500 + i * 260, 0.03));
  },
  marbles: (n = 3) => { for (let i = 0; i < n; i++) clink(0.1 * i + (i % 2) * 0.02, 1900 + ((i * 370) % 900)); },
  ladder: () => PENTA.slice(0, 8).forEach((n, i) => { wood(i * 0.09, 500 + i * 70, 0.1); note(step(n), i * 0.09, 0.2, 0.09); }),
  slide: () => {
    note(980, 0, 0.75, 0.13, { type: 'sine', to: 170, attack: 0.03 });
    hiss(0, 0.7, 0.05, 4200, 900, 3);
    [0, 1, 2, 3].forEach((i) => ha(0.85 + i * 0.13, 420 - i * 32));
  },
  crack: () => { hiss(0, 0.09, 0.2, 2600, 1200, 0.8); wood(0.03, 480, 0.18); },
  hatch: () => {
    hiss(0, 0.16, 0.18, 3000, 900, 0.8);
    note(700, 0.2, 0.16, 0.12, { type: 'sine', to: 1300 });
    note(900, 0.4, 0.2, 0.12, { type: 'sine', to: 1700 });
    [0, 4, 7, 12, 16].forEach((n, i) => note(step(n + 5), 0.65 + i * 0.08, 0.4, 0.08));
  },
  gold: () => [0, 7, 12, 19, 24].forEach((n, i) => { note(step(n + 5), i * 0.07, 0.5, 0.07, { type: 'sine' }); clink(i * 0.07, 2600 + i * 200, 0.03); }),
  visitor: () => { note(520, 0, 0.1, 0.1, { to: 700 }); note(520, 0.16, 0.16, 0.1, { to: 830 }); },
  again: () => { [0, 5, 9].forEach((n, i) => wood(i * 0.07, step(n + 5), 0.14)); },
  // one extra colour per celebration
  confetti: () => { hiss(0, 0.12, 0.16, 900, 3200, 0.7); hiss(0.1, 0.6, 0.03, 3500, 5500, 2); },
  rain: () => { for (let i = 0; i < 9; i++) clink(0.12 + i * 0.07 + (i % 3) * 0.02, 1400 + ((i * 530) % 1300), 0.05); },
  stamp: () => { note(130, 0.12, 0.22, 0.3, { type: 'sine', to: 60 }); hiss(0.12, 0.08, 0.12, 700, 300, 0.7); },
  flip: () => { note(300, 0, 0.35, 0.09, { type: 'sine', to: 1200, attack: 0.05 }); clink(0.38, 2400, 0.09); },
  parade: () => [0, 1, 2, 3, 4, 5].forEach((i) => wood(i * 0.14, i % 2 ? 520 : 700, 0.13)),
  wave: () => PENTA.slice(0, 6).forEach((n, i) => note(step(n + 12), i * 0.08, 0.22, 0.05, { type: 'sine' })),
  disco: () => [0, 1, 2, 3].forEach((i) => { note(90, i * 0.22, 0.14, 0.2, { type: 'sine', to: 55 }); hiss(i * 0.22 + 0.11, 0.05, 0.06, 6000, 5000); }),
  bounce: () => [0, 0.42, 0.72, 0.92].forEach((at, i) => { note(240 - i * 20, at + 0.12, 0.16, 0.2 - i * 0.04, { type: 'sine', to: 520 - i * 60 }); hiss(at + 0.12, 0.05, 0.08, 500, 260, 0.8); }),
  roll: () => { note(300, 0, 0.12, 0.09, { type: 'sine', to: 460 }); note(270, 0.2, 0.1, 0.06, { type: 'sine', to: 400 }); },
};

export function play(name, arg) {
  if (!on) return;
  const c = audio();
  if (!c) return;
  if (c.state === 'running') return run(name, arg);
  waiting = { name, arg, at: performance.now() };
  wake();
}
function run(name, arg) {
  try {
    TUNES[name](arg);
  } catch {
    /* a sound must never break the game */
  }
}
export function buzz(pattern) {
  if (!on || typeof navigator.vibrate !== 'function') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { navigator.vibrate(pattern); } catch { /* not allowed */ }
}
