// The flyer studio: one semantic design, every size, a focal point that
// survives the switch, and a PNG export drawn by the same model.

import { resolvePalette, applyPalette, normalizeHex, BOTANICAL, PAPER } from './palette.js';
import { Sound } from './sound.js';
import { growIn, glint, petals } from './motion.js';
import { status, pulse } from './ui.js';

const PHOTO_SRC = 'assets/photos/path.webp';
const META = 'Sundays in October · Grace Chapel';
const KICKER = 'A sermon series';

const RATIOS = {
  square: { w: 1, h: 1, out: [1080, 1080], label: '1080 × 1080', title: 0.095, sub: 0.036 },
  portrait: { w: 4, h: 5, out: [1080, 1350], label: '1080 × 1350', title: 0.115, sub: 0.042 },
  story: { w: 9, h: 16, out: [1080, 1920], label: '1080 × 1920', title: 0.13, sub: 0.048 },
};

const state = {
  ratio: 'square',
  accent: BOTANICAL.moss,
  paletteName: 'moss',
  fx: 50,
  fy: 50,
  title: 'Psalms of Ascent',
  sub: 'Four weeks on the road home.',
};

let els = {};
let shown = false;
let photoImg = null;

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

function fitFor(text) {
  const len = Math.max(8, (text || '').trim().length);
  return Math.max(0.5, Math.min(1, Math.sqrt(18 / len)));
}

function applyFit() {
  const fit = fitFor(state.title);
  els.flyer.style.setProperty('--flyer-fit', fit.toFixed(3));
  els.readFit.textContent = `${Math.round(fit * 100)}%`;
  return fit;
}

function applyFocal() {
  els.flyer.style.setProperty('--fx', `${state.fx.toFixed(1)}%`);
  els.flyer.style.setProperty('--fy', `${state.fy.toFixed(1)}%`);
  els.readFocus.textContent = `${Math.round(state.fx)}% · ${Math.round(state.fy)}%`;
  els.photo.setAttribute('aria-valuetext', `Focal point ${Math.round(state.fx)} percent, ${Math.round(state.fy)} percent`);
}

function markFlyerSwatch() {
  const norm = normalizeHex(state.accent);
  for (const b of els.swatches.querySelectorAll('.swatch')) {
    const on = normalizeHex(b.dataset.accent) === norm;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
  if (document.activeElement !== els.brandInput) els.brandInput.value = norm || BOTANICAL.moss;
}

function applyFlyerPalette() {
  const pal = resolvePalette(state.accent, PAPER);
  applyPalette(els.flyer, pal);
  markFlyerSwatch();
  els.readContrast.textContent = `${pal.contrast.toFixed(1)}:1`;
  els.flyer.dataset.palette = state.paletteName || 'custom';
  return pal;
}

function setRatio(ratio, { quiet = false } = {}) {
  const R = RATIOS[ratio];
  if (!R) return;
  state.ratio = ratio;
  els.flyer.dataset.ratio = ratio;
  for (const b of els.ratios.querySelectorAll('.seed')) {
    const on = b.dataset.ratio === ratio;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
  layout();
  applyFit();
  els.readSize.textContent = R.label;
  growIn(els.flyer, 'card');
  if (!quiet) {
    Sound.play('paper');
    const b = els.ratios.querySelector('.seed.on');
    if (b) {
      const r = b.getBoundingClientRect();
      glint(r.left + r.width / 2, r.top + r.height / 2);
    }
    status(`${R.label}. One design, same words, same focal point.`);
  }
}

function layout() {
  if (!els.stage) return;
  const R = RATIOS[state.ratio];
  const stageW = els.stage.clientWidth;
  const availW = Math.max(150, stageW - Math.min(68, Math.max(32, stageW * 0.12)));
  const availH = 440;
  let h = availH;
  let w = (h * R.w) / R.h;
  if (w > availW) { w = availW; h = (w * R.h) / R.w; }
  w = Math.round(w); h = Math.round(h);
  els.flyer.style.setProperty('--flyer-w', `${w}px`);
  els.flyer.style.setProperty('--flyer-h', `${h}px`);
  els.flyer.style.setProperty('--flyer-title', `${(w * R.title).toFixed(1)}px`);
  els.flyer.style.setProperty('--flyer-sub-size', `${(w * R.sub).toFixed(1)}px`);
}

function setFlyerPalette(accent, { name = null, quiet = false } = {}) {
  const norm = normalizeHex(accent);
  if (!norm) return null;
  state.accent = norm;
  state.paletteName = name;
  const pal = applyFlyerPalette();
  if (!quiet) {
    Sound.play('detent');
    const sw = els.swatches.querySelector('.swatch.on') || els.swatches;
    const r = sw.getBoundingClientRect();
    glint(r.left + r.width / 2, r.top + r.height / 2);
    pulse(sw);
    status(`${pal.softened ? 'Color softened into the botanical palette' : 'Palette applied'} · accent contrast ${pal.contrast.toFixed(1)}:1`);
  }
  return pal;
}

/* ---------- focal point drag ---------- */

function wirePhoto() {
  const photo = els.photo;
  photo.setAttribute('role', 'slider');
  photo.setAttribute('aria-valuemin', '0');
  photo.setAttribute('aria-valuemax', '100');
  photo.setAttribute('aria-label', 'Photo focal point. Drag, or use the arrow keys.');

  let drag = null;

  photo.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    ev.preventDefault();
    const rect = photo.getBoundingClientRect();
    const start = { x: ev.clientX, y: ev.clientY, fx: state.fx, fy: state.fy };
    const pid = ev.pointerId;
    let active = false;
    const abort = new AbortController();
    const { signal } = abort;
    photo.setPointerCapture?.(pid);

    const cleanup = () => {
      abort.abort();
      photo.classList.remove('aiming');
      drag = null;
    };
    const cancel = () => cleanup();

    const move = (e) => {
      if (e.pointerId !== pid) return;
      if (!active) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 3) return;
        active = true;
        drag = { cancel };
        photo.classList.add('aiming');
        Sound.play('pickup');
      }
      e.preventDefault();
      state.fx = clamp(start.fx - ((e.clientX - start.x) / rect.width) * 100, 0, 100);
      state.fy = clamp(start.fy - ((e.clientY - start.y) / rect.height) * 100, 0, 100);
      applyFocal();
    };

    const up = (e) => {
      if (e.pointerId !== pid) return;
      if (!active) { cleanup(); return; }
      cleanup();
      Sound.play('drop');
      const r = photo.getBoundingClientRect();
      glint(r.left + (state.fx / 100) * r.width, r.top + (state.fy / 100) * r.height);
      status(`Focal point at ${Math.round(state.fx)}% · ${Math.round(state.fy)}%. Every size keeps it.`);
    };

    window.addEventListener('pointermove', move, { passive: false, signal });
    window.addEventListener('pointerup', up, { signal });
    window.addEventListener('pointercancel', cancel, { signal });
    window.addEventListener('blur', cancel, { signal });
  });

  photo.addEventListener('keydown', (ev) => {
    const map = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const dir = map[ev.key];
    if (!dir) return;
    ev.preventDefault();
    const step = ev.shiftKey ? 12 : 4;
    state.fx = clamp(state.fx + dir[0] * step, 0, 100);
    state.fy = clamp(state.fy + dir[1] * step, 0, 100);
    applyFocal();
    Sound.play('detent');
    const r = photo.getBoundingClientRect();
    glint(r.left + (state.fx / 100) * r.width, r.top + (state.fy / 100) * r.height);
    status(`Focal point at ${Math.round(state.fx)}% · ${Math.round(state.fy)}%. Every size keeps it.`);
  });
}

/* ---------- text ---------- */

function wireText() {
  for (const el of [els.title, els.sub]) {
    el.addEventListener('input', () => {
      const key = el === els.title ? 'title' : 'sub';
      state[key] = el.textContent.replace(/\s+/g, ' ').trim() || (key === 'title' ? 'Untitled' : '');
      if (key === 'title') {
        const fit = applyFit();
        status(fit < 0.99 ? `Title auto-fit to ${Math.round(fit * 100)}%. It never clips.` : 'Words saved. The design reflows with the text.');
      } else {
        status('Words saved. The design reflows with the text.');
      }
    });
    el.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); el.blur(); }
      if (ev.key === 'Escape') { ev.preventDefault(); el.blur(); }
    });
  }
}

/* ---------- export: one model, a second renderer ---------- */

function loadImage(src) {
  if (src === PHOTO_SRC && photoImg) return Promise.resolve(photoImg);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { if (src === PHOTO_SRC) photoImg = img; resolve(img); };
    img.onerror = reject;
    img.src = src;
  });
}

function wrapLines(g, text, maxW) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (g.measureText(candidate).width > maxW && line) { lines.push(line); line = word; }
    else line = candidate;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

function drawBlossom(g, cx, cy, r, petal, center) {
  g.save();
  g.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    g.beginPath();
    g.arc(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, r * 0.52, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = center;
  g.beginPath();
  g.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawFlyer(canvas, img, pal) {
  const R = RATIOS[state.ratio];
  const [W, H] = R.out;
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  const fit = fitFor(state.title);

  // Photo, cover, with the same focal point as the stage.
  const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const dx = (W - dw) * (state.fx / 100);
  const dy = (H - dh) * (state.fy / 100);
  g.drawImage(img, dx, dy, dw, dh);

  // A warm wash at the foot so the card sits in light.
  const wash = g.createLinearGradient(0, H * 0.55, 0, H);
  wash.addColorStop(0, 'rgba(60, 40, 20, 0)');
  wash.addColorStop(1, 'rgba(60, 40, 20, 0.22)');
  g.fillStyle = wash;
  g.fillRect(0, H * 0.55, W, H * 0.45);

  // Card metrics.
  const pad = W * 0.042;
  const cardX = pad;
  const cardW = W - pad * 2;
  const cardPadX = W * 0.062;
  const innerW = cardW - cardPadX * 2;
  const t = W * 0.052;
  const b = W * 0.046;
  const kickerSize = W * 0.027;
  const titleSize = W * R.title * fit;
  const subSize = W * R.sub * Math.max(0.82, fit);
  const metaSize = W * 0.03;
  const kickerFont = `600 ${kickerSize}px "Instrument Sans", system-ui, sans-serif`;
  const titleFont = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
  const subFont = `400 ${subSize}px "Newsreader", Georgia, serif`;
  const metaFont = `500 ${metaSize}px "Instrument Sans", system-ui, sans-serif`;

  g.textBaseline = 'top';
  g.font = titleFont;
  const titleLines = wrapLines(g, state.title, innerW);
  g.font = subFont;
  const subLines = wrapLines(g, state.sub, innerW);

  const kickerH = kickerSize;
  const titleLH = titleSize * 0.94;
  const subLH = subSize * 1.34;
  const gap1 = W * 0.026;
  const gap2 = W * 0.022;
  const gap3 = W * 0.03;
  const gap4 = W * 0.022;
  const dividerH = Math.max(1, W * 0.0014);
  const metaH = metaSize;
  const titleH = titleLines.length * titleLH;
  const subH = subLines.length * subLH;
  const cardH = t + kickerH + gap1 + titleH + gap2 + subH + gap3 + dividerH + gap4 + metaH + b;
  const cardY = H - pad - cardH;
  const radius = cardW * 0.044;

  // Card with a warm shadow.
  g.save();
  g.shadowColor = 'rgba(60, 40, 20, 0.42)';
  g.shadowBlur = W * 0.05;
  g.shadowOffsetY = W * 0.012;
  g.fillStyle = '#fffdf6';
  g.beginPath();
  g.roundRect(cardX, cardY, cardW, cardH, radius);
  g.fill();
  g.restore();
  g.save();
  g.strokeStyle = 'rgba(86, 62, 38, 0.16)';
  g.lineWidth = Math.max(1, W * 0.0013);
  g.beginPath();
  g.roundRect(cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1, radius);
  g.stroke();
  g.restore();

  const x = cardX + cardPadX;
  let y = cardY + t;

  // Kicker and blossom mark.
  g.font = kickerFont;
  g.fillStyle = pal.accentStrong;
  if ('letterSpacing' in g) g.letterSpacing = `${W * 0.0042}px`;
  g.fillText(KICKER.toUpperCase(), x, y + kickerSize * 0.12);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  drawBlossom(g, cardX + cardW - cardPadX - W * 0.019, y + kickerSize * 0.55, W * 0.019, '#7a9659', '#d8a24a');
  y += kickerH + gap1;

  // Title.
  g.font = titleFont;
  g.fillStyle = '#33291f';
  for (const line of titleLines) { g.fillText(line, x, y - titleSize * 0.08); y += titleLH; }
  y += gap2;

  // Subtitle.
  g.font = subFont;
  g.fillStyle = '#63513f';
  for (const line of subLines) { g.fillText(line, x, y); y += subLH; }
  y += gap3;

  // Divider and meta.
  g.strokeStyle = 'rgba(86, 62, 38, 0.16)';
  g.lineWidth = dividerH;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + innerW, y);
  g.stroke();
  y += dividerH + gap4;

  g.font = metaFont;
  g.fillStyle = '#85725d';
  g.fillText(META, x, y);
}

async function exportPng() {
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch { /* fonts still load */ } }
  const img = await loadImage(PHOTO_SRC);
  const canvas = document.createElement('canvas');
  const pal = resolvePalette(state.accent, PAPER);
  drawFlyer(canvas, img, pal);
  const R = RATIOS[state.ratio];
  const stage = document.getElementById('play-stage');
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      const bytes = blob ? blob.size : 0;
      if (stage) stage.dataset.export = `${canvas.width}x${canvas.height}:${bytes}`;
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bloom-flyer-${state.ratio}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      Sound.play('publish');
      const btn = document.getElementById('export-png');
      const r = btn ? btn.getBoundingClientRect() : null;
      if (r) { glint(r.left + r.width / 2, r.top + r.height / 2); petals(r.left + r.width / 2, r.top, { count: 8, burst: 54 }); }
      status(`PNG exported: ${R.label} · ${Math.round(bytes / 1024)} KB. The stage and the PNG read one model.`);
      resolve({ blob, width: canvas.width, height: canvas.height, bytes });
    }, 'image/png');
  });
}

/* ---------- wiring ---------- */

export function initFlyer() {
  els = {
    stage: document.getElementById('flyer-stage'),
    flyer: document.getElementById('flyer'),
    photo: document.getElementById('flyer-photo'),
    title: document.querySelector('[data-flyer="title"]'),
    sub: document.querySelector('[data-flyer="sub"]'),
    ratios: document.getElementById('flyer-ratios'),
    swatches: document.getElementById('flyer-swatches'),
    brandInput: document.getElementById('flyer-brand'),
    exportBtn: document.getElementById('export-png'),
    uglyBtn: document.getElementById('ugly-brand'),
    readSize: document.getElementById('fl-read-size'),
    readFit: document.getElementById('fl-read-fit'),
    readFocus: document.getElementById('fl-read-focus'),
    readContrast: document.getElementById('fl-read-contrast'),
  };
  if (!els.flyer) return null;

  els.ratios.addEventListener('click', (ev) => {
    const b = ev.target.closest('.seed');
    if (b) setRatio(b.dataset.ratio);
  });

  els.swatches.addEventListener('click', (ev) => {
    const b = ev.target.closest('.swatch');
    if (b) setFlyerPalette(b.dataset.accent, { name: b.dataset.name });
  });

  els.brandInput.addEventListener('input', () => {
    const pal = resolvePalette(els.brandInput.value, PAPER);
    applyPalette(els.flyer, pal);
    markFlyerSwatch();
    els.readContrast.textContent = `${pal.contrast.toFixed(1)}:1`;
  });
  els.brandInput.addEventListener('change', () => {
    setFlyerPalette(els.brandInput.value, { name: null });
  });

  els.uglyBtn.addEventListener('click', () => {
    const pal = setFlyerPalette('#ff00ff', { name: null, quiet: true });
    Sound.play('knock');
    const r = els.uglyBtn.getBoundingClientRect();
    glint(r.left + r.width / 2, r.top + r.height / 2);
    status(`Magenta softened into the botanical palette · accent contrast ${pal.contrast.toFixed(1)}:1. Still composed.`);
  });

  els.exportBtn.addEventListener('click', () => { exportPng().catch(() => status('Export failed. The stage is still intact.')); });

  wirePhoto();
  wireText();

  if ('ResizeObserver' in window) new ResizeObserver(() => layout()).observe(els.stage);
  window.addEventListener('resize', layout);

  setRatio('square', { quiet: true });
  applyFlyerPalette();
  applyFocal();
  applyFit();
  els.readSize.textContent = RATIOS.square.label;

  return {
    show() {
      if (!shown) shown = true;
      layout();
      applyFit();
    },
    layout,
    exportPng: () => exportPng(),
    getState: () => ({ ...state }),
  };
}
