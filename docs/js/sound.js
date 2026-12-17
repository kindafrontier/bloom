// Studio foley audio engine: warm lowpass master bus, per-cue cooldowns,
// subtle pitch and gain humanization, and reduced-motion / hidden-tab guards.

const STORE_KEY = 'bloom.sound';
const COOLDOWN_MS = {
  lift: 105,
  tick: 88,
  plop: 130,
  paper: 185,
  pick: 95,
  chime: 300,
  publish: 650,
};

let ctx = null;
let masterBus = null;
let warmNoise = null;
const lastPlayed = new Map();

function readMuted() {
  try { return localStorage.getItem(STORE_KEY) === 'off'; } catch { return false; }
}

function writeMuted(muted) {
  try { localStorage.setItem(STORE_KEY, muted ? 'off' : 'on'); } catch {}
}

function isCalm() {
  if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'off') return true;
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

function ensureAudio() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new AC();
      masterBus = null;
      warmNoise = null;
    }
    if (!masterBus) {
      const gain = ctx.createGain();
      gain.gain.value = 0.44;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 5400;
      lp.Q.value = 0.42;
      gain.connect(lp);
      lp.connect(ctx.destination);
      masterBus = gain;
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return { c: ctx, out: masterBus };
  } catch {
    return null;
  }
}

function getNoise(c) {
  if (!warmNoise) {
    const len = Math.floor(c.sampleRate * 0.9);
    warmNoise = c.createBuffer(1, len, c.sampleRate);
    const data = warmNoise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.045 * w) / 1.045;
      data[i] = last * 3.1;
    }
  }
  const src = c.createBufferSource();
  src.buffer = warmNoise;
  return src;
}

function tone(c, out, { f0, f1 = null, type = 'sine', dur = 0.16, gain = 0.1, attack = 0.005, at = 0 }) {
  try {
    const t0 = c.currentTime + at;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, f0), t0);
    if (f1) osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.3));
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(out);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  } catch {}
}

function brush(c, out, { dur = 0.12, gain = 0.12, freq = 1050, toFreq = null, q = 0.9, type = 'bandpass', at = 0 }) {
  try {
    const t0 = c.currentTime + at;
    const src = getNoise(c);
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    if (toFreq) filter.frequency.exponentialRampToValueAtTime(toFreq, t0 + dur);
    filter.Q.value = q;
    const amp = c.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(out);
    src.start(t0);
    src.stop(t0 + dur + 0.04);
  } catch {}
}

export const Sound = {
  muted: readMuted(),
  unlocked: false,

  init() {
    const unlock = () => this.unlock();
    window.addEventListener('pointerdown', unlock, { capture: true, once: true });
    window.addEventListener('keydown', unlock, { capture: true, once: true });
  },

  unlock() {
    if (this.unlocked) {
      if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {});
      return;
    }
    if (ensureAudio()) this.unlocked = true;
  },

  setMuted(value) {
    this.muted = Boolean(value);
    writeMuted(this.muted);
    if (!this.muted) this.unlock();
  },

  toggle() {
    this.setMuted(!this.muted);
    return this.muted;
  },

  play(cue) {
    if (this.muted || document.hidden || isCalm()) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    const now = performance.now();
    const gap = COOLDOWN_MS[cue] ?? 100;
    if (now - (lastPlayed.get(cue) ?? -Infinity) < gap) return;
    lastPlayed.set(cue, now);

    const env = ensureAudio();
    if (!env) return;
    const { c, out } = env;
    const pitch = cue === 'chime' || cue === 'publish' ? 1 : 0.975 + Math.random() * 0.05;
    const level = 0.94 + Math.random() * 0.1;

    switch (cue) {
      case 'lift':
        brush(c, out, { dur: 0.07, gain: 0.12 * level, freq: 780 * pitch, toFreq: 1420 * pitch, q: 0.85 });
        tone(c, out, { f0: 410 * pitch, f1: 520 * pitch, dur: 0.08, gain: 0.045 * level });
        break;
      case 'tick':
        tone(c, out, { f0: 960 * pitch, f1: 420 * pitch, type: 'triangle', dur: 0.042, gain: 0.095 * level, attack: 0.002 });
        brush(c, out, { dur: 0.028, gain: 0.05 * level, freq: 2100 * pitch, q: 1.4 });
        break;
      case 'plop':
        tone(c, out, { f0: 168 * pitch, f1: 74 * pitch, dur: 0.145, gain: 0.22 * level, attack: 0.004 });
        brush(c, out, { dur: 0.07, gain: 0.085 * level, type: 'lowpass', freq: 520 * pitch, q: 0.6 });
        break;
      case 'paper':
        brush(c, out, { dur: 0.17, gain: 0.11 * level, freq: 1480 * pitch, toFreq: 490 * pitch, q: 0.72 });
        break;
      case 'pick':
        tone(c, out, { f0: 540 * pitch, f1: 680 * pitch, dur: 0.07, gain: 0.06 * level, attack: 0.003 });
        break;
      case 'chime':
        tone(c, out, { f0: 880, dur: 0.34, gain: 0.065 * level, attack: 0.005 });
        tone(c, out, { f0: 1318.5, dur: 0.38, gain: 0.048 * level, attack: 0.007, at: 0.055 });
        break;
      case 'publish':
        [523.25, 659.25, 783.99].forEach((f, i) => {
          tone(c, out, { f0: f, type: 'triangle', dur: 0.56, gain: 0.085 * level, attack: 0.01, at: i * 0.085 });
          tone(c, out, { f0: f * 2, type: 'sine', dur: 0.34, gain: 0.022 * level, attack: 0.012, at: i * 0.085 });
        });
        break;
      default:
        break;
    }
  },
};
