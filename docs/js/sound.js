// Sound like the world, not the computer.
// Small synthesized cues: wood, paper, chime, water. No audio files.

let ctx = null;
let master = null;
let noiseBuffer = null;
const MUTE_KEY = 'bloom.muted';

function readMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

function writeMuted(value) {
  try { localStorage.setItem(MUTE_KEY, value ? '1' : '0'); } catch { /* storage may be blocked */ }
}

export const Sound = {
  muted: readMuted(),
  unlocked: false,

  init() {
    const once = () => { this.unlock(); };
    window.addEventListener('pointerdown', once, { capture: true, once: true });
    window.addEventListener('keydown', once, { capture: true, once: true });
  },

  unlock() {
    if (this.unlocked) { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      this.unlocked = true;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { ctx = null; }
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

  _noise() {
    if (!ctx) return null;
    if (!noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04; // gently brown-tinted noise reads warmer
        data[i] = last * 3.2;
      }
    }
    return noiseBuffer;
  },

  _tone({ freq, toFreq = null, type = 'sine', dur = 0.3, gain = 0.12, attack = 0.006, when = 0 }) {
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },

  _noiseBurst({ dur = 0.14, gain = 0.14, type = 'bandpass', freq = 900, toFreq = null, q = 0.9, when = 0 }) {
    if (!ctx || this.muted) return;
    const buf = this._noise();
    if (!buf) return;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    if (toFreq) filter.frequency.exponentialRampToValueAtTime(toFreq, t0 + dur);
    filter.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  },

  play(name) {
    if (this.muted) return;
    if (!ctx) this.unlock();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    switch (name) {
      case 'pickup':
        this._noiseBurst({ dur: 0.075, gain: 0.13, freq: 820, toFreq: 1350, q: 0.8 });
        this._tone({ freq: 430, toFreq: 520, type: 'sine', dur: 0.09, gain: 0.05 });
        break;
      case 'detent':
        this._tone({ freq: 1318.5, type: 'sine', dur: 0.42, gain: 0.085, attack: 0.004 });
        this._tone({ freq: 1975.5, type: 'sine', dur: 0.3, gain: 0.04, attack: 0.004 });
        this._tone({ freq: 2637, type: 'sine', dur: 0.16, gain: 0.018, attack: 0.003 });
        break;
      case 'drop':
        this._tone({ freq: 150, toFreq: 68, type: 'sine', dur: 0.17, gain: 0.24, attack: 0.004 });
        this._noiseBurst({ dur: 0.09, gain: 0.1, type: 'lowpass', freq: 520, q: 0.6 });
        break;
      case 'paper':
        this._noiseBurst({ dur: 0.2, gain: 0.1, freq: 1500, toFreq: 520, q: 0.7 });
        break;
      case 'petal':
        this._tone({ freq: 987.8, type: 'sine', dur: 0.3, gain: 0.05, attack: 0.006 });
        this._tone({ freq: 1318.5, type: 'sine', dur: 0.34, gain: 0.035, attack: 0.008, when: 0.05 });
        break;
      case 'publish':
        [523.25, 659.25, 783.99].forEach((f, i) => {
          this._tone({ freq: f, type: 'triangle', dur: 0.62, gain: 0.11, attack: 0.01, when: i * 0.095 });
          this._tone({ freq: f * 2, type: 'sine', dur: 0.4, gain: 0.03, attack: 0.012, when: i * 0.095 });
        });
        this._tone({ freq: 1567.98, type: 'sine', dur: 0.5, gain: 0.028, attack: 0.02, when: 0.3 });
        break;
      case 'knock':
        this._tone({ freq: 190, toFreq: 120, type: 'triangle', dur: 0.13, gain: 0.2, attack: 0.004 });
        this._noiseBurst({ dur: 0.03, gain: 0.08, type: 'lowpass', freq: 320, q: 0.7 });
        break;
      default:
        break;
    }
  },
};
