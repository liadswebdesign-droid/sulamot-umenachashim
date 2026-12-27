import { beforeEach, describe, expect, it, vi } from 'vitest';

// A stand-in for the browser's audio: it wakes only when `allow` says the gesture counts, and logs started notes.
let started, allow, listeners, clock, live;
class FakeAudio {
  constructor() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; live = this; }
  set(state) { this.state = state; this.onstatechange?.(); }
  resume() { return allow ? Promise.resolve().then(() => this.set('running')) : new Promise(() => {}); }
  node() { const p = { setValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 0 }; return { gain: p, frequency: p, Q: p, connect: (x) => x, start: () => started.push(this.state), stop() {} }; }
  createGain() { return this.node(); }
  createOscillator() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  createDynamicsCompressor() { return this.node(); }
  createBufferSource() { return this.node(); }
  createBuffer(_, n) { return { getChannelData: () => new Float32Array(n) }; }
}
const fire = async (name) => { (listeners[name] || []).forEach((f) => f({})); await new Promise((r) => setTimeout(r)); };

let m;
beforeEach(async () => {
  [started, allow, listeners, clock] = [[], false, {}, 1000];
  vi.stubGlobal('window', { AudioContext: FakeAudio, addEventListener: (n, f) => (listeners[n] ||= []).push(f) });
  vi.stubGlobal('performance', { now: () => clock });
  vi.resetModules();
  m = await import('./sound.js');
  m.initSound();
});

describe('waking the audio', () => {
  it('the very first tap is heard, also where only the finger going up counts', async () => {
    await fire('pointerdown');
    m.play('tap');
    expect(started).toEqual([]);
    allow = true;
    await fire('touchend');
    expect(started.length).toBeGreaterThan(0);
    expect(started.every((s) => s === 'running')).toBe(true);
  });
  it('a sound that waited too long is dropped', async () => {
    m.play('right');
    clock += 5000;
    allow = true;
    await fire('click');
    expect(started).toEqual([]);
  });
  it('comes back after a phone call', async () => {
    allow = true;
    await fire('click');
    live.state = 'interrupted';
    await fire('click');
    expect(live.state).toBe('running');
  });
  it('muted: nothing plays, not even what was waiting', async () => {
    m.play('right');
    m.setSound(false);
    allow = true;
    live.set('running');
    m.play('big');
    expect(started).toEqual([]);
  });
});

it('every sound plays', async () => {
  allow = true;
  await fire('click');
  for (const name of m.NAMES()) {
    const before = started.length;
    m.play(name);
    expect(started.length, name).toBeGreaterThan(before);
  }
});
