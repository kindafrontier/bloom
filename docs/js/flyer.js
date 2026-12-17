// Studio 3: Multi-Format Poster Studio.
// Zero permanent right-hand inspector rail.
// One semantic design drives 1:1 Square, 4:5 Portrait, 9:16 Story, 16:9 Slide, and full-res PNG export.
// Direct manipulation on the artboard: focal-point photo drag, draggable headline lockup with
// burnished-brass selection frame, corner width resize, magnetic snap guides (6.5%, 50%, 93.5%),
// anchored floating micro-toolbar that hides mid-drag, binary-search auto-fit, and adaptive photo scrim.

import { resolvePalette, applyPalette, normalizeHex, PALETTES, PAPER, INK, hexToRgb } from './palette.js';
import { Sound } from './sound.js';
import { growIn, motes, glint } from './motion.js';
import { announce, toast, watchDrag } from './ui.js';

const STORAGE_KEY = 'bloom.studio.poster.v2';

const PHOTOS = {
  courtyard: { src: 'assets/photos/courtyard.webp', label: 'Courtyard' },
  path: { src: 'assets/photos/path.webp', label: 'Ridge path' },
  studio: { src: 'assets/photos/studio.webp', label: 'Studio' },
  table: { src: 'assets/photos/table.webp', label: 'Table' },
};

const RATIOS = {
  square: { w: 1, h: 1, out: [1080, 1080], label: '1:1', dims: '1080 x 1080' },
  portrait: { w: 4, h: 5, out: [1080, 1350], label: '4:5', dims: '1080 x 1350' },
  story: { w: 9, h: 16, out: [1080, 1920], label: '9:16', dims: '1080 x 1920' },
  slide: { w: 16, h: 9, out: [1920, 1080], label: '16:9', dims: '1920 x 1080' },
};

const SNAP_PCT = [6.5, 50, 93.5];
const SNAP_TOL = 2.2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clone = (v) => JSON.parse(JSON.stringify(v));

function defaultState() {
  return {
    ratio: 'square',
    photo: 'courtyard',
    accent: PALETTES.moss,
    paletteName: 'moss',
    fx: 50,
    fy: 46,
    boxX: 50,      // center X in % of artboard (50 = centered)
    boxY: 76,      // center Y in % of artboard
    boxW: 86,      // width in % of artboard (56..94)
    align: 'left', // 'left' | 'center'
    scrim: 0.34,   // adaptive scrim strength (0.15..0.65)
    kicker: 'Autumn exhibition',
    title: 'Form & Daylight',
    sub: 'Unfired vessels, cotton rag folios, and architectural studies.',
    meta: 'October 18 to November 9, Portland',
  };
}

function sanitize(raw) {
  const b = defaultState();
  if (!raw || typeof raw !== 'object') return b;
  const boxW = clamp(Number(raw.boxW) || b.boxW, 54, 94);
  const half = boxW / 2;
  return {
    ratio: raw.ratio in RATIOS ? raw.ratio : b.ratio,
    photo: raw.photo in PHOTOS ? raw.photo : b.photo,
    accent: normalizeHex(raw.accent) || b.accent,
    paletteName: raw.paletteName ?? null,
    fx: clamp(Number.isFinite(raw.fx) ? raw.fx : b.fx, 0, 100),
    fy: clamp(Number.isFinite(raw.fy) ? raw.fy : b.fy, 0, 100),
    boxX: clamp(Number.isFinite(raw.boxX) ? raw.boxX : b.boxX, half + 3, 100 - half - 3),
    boxY: clamp(Number.isFinite(raw.boxY) ? raw.boxY : b.boxY, 22, 84),
    boxW,
    align: raw.align === 'center' ? 'center' : 'left',
    scrim: clamp(Number.isFinite(raw.scrim) ? raw.scrim : b.scrim, 0.14, 0.65),
    kicker: typeof raw.kicker === 'string' ? raw.kicker.slice(0, 60) : b.kicker,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.slice(0, 120) : b.title,
    sub: typeof raw.sub === 'string' ? raw.sub.slice(0, 180) : b.sub,
    meta: typeof raw.meta === 'string' ? raw.meta.slice(0, 90) : b.meta,
  };
}

export function createPosterStudio({ onHistoryChange } = {}) {
  const mat = document.getElementById('poster-mat');
  const board = document.getElementById('poster-board');
  const photoLayer = document.getElementById('poster-photo');
  const photoImg = document.getElementById('poster-photo-img');
  const scrimLayer = document.getElementById('poster-scrim');
  const card = document.getElementById('poster-card');
  const resizeHandle = document.getElementById('poster-resize');
  const guideX = document.getElementById('poster-guide-x');
  const guideY = document.getElementById('poster-guide-y');
  const toolbar = document.getElementById('poster-toolbar');
  const readout = document.getElementById('poster-readout');
  const dock = document.getElementById('poster-dock');
  if (!mat || !board || !card) return null;

  let state = load();
  let past = [];
  let future = [];
  let selected = false;
  let activeDrag = null;
  let typingBefore = null;
  let typingTimer = null;
  let exportImgCache = {};

  // Preload photos for crisp PNG export
  for (const [k, info] of Object.entries(PHOTOS)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = info.src;
    exportImgCache[k] = img;
  }

  function load() {
    try {
      if (new URLSearchParams(location.search).has('fresh')) {
        localStorage.removeItem(STORAGE_KEY);
        return defaultState();
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return sanitize(JSON.parse(raw));
    } catch {}
    return defaultState();
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function notifyHistory() {
    onHistoryChange?.({ canUndo: past.length > 0, canRedo: future.length > 0 });
  }

  function pushHistory(prev) {
    if (JSON.stringify(prev) === JSON.stringify(state)) return;
    past.push(prev);
    if (past.length > 60) past.shift();
    future = [];
    save();
    notifyHistory();
  }

  function flushTyping() {
    if (typingBefore) { pushHistory(typingBefore); typingBefore = null; }
    clearTimeout(typingTimer);
  }

  // Fit artboard smoothly inside the full-bleed studio mat
  function layoutBoard() {
    const R = RATIOS[state.ratio];
    const mw = mat.clientWidth;
    const mh = mat.clientHeight;
    if (mw < 40 || mh < 40) return;
    const padX = Math.min(72, Math.max(24, mw * 0.08));
    const padY = Math.min(56, Math.max(24, mh * 0.08));
    const availW = Math.max(160, mw - padX * 2);
    const availH = Math.max(200, mh - padY * 2);

    let h = availH;
    let w = (h * R.w) / R.h;
    if (w > availW) { w = availW; h = (w * R.h) / R.w; }
    w = Math.round(w);
    h = Math.round(h);

    board.style.width = `${w}px`;
    board.style.height = `${h}px`;
    fitTitle();
    positionToolbar();
  }

  // Exact binary-search font sizing so headline never clips on any ratio
  function fitTitle() {
    const titleEl = card.querySelector('[data-poster-field="title"]');
    if (!titleEl) return;
    const bw = board.clientWidth || 420;
    const cardW = card.clientWidth || (bw * state.boxW / 100);
    const maxPx = clamp(cardW * (state.ratio === 'story' ? 0.145 : 0.125), 22, 54);
    const minPx = 15;
    let lo = minPx, hi = maxPx, best = minPx;
    for (let i = 0; i < 11; i++) {
      const mid = (lo + hi) / 2;
      titleEl.style.fontSize = `${mid.toFixed(1)}px`;
      const lh = parseFloat(getComputedStyle(titleEl).lineHeight) || mid * 1.08;
      const lines = Math.round(titleEl.scrollHeight / lh);
      if (lines <= 3 && titleEl.scrollWidth <= titleEl.clientWidth + 2) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    titleEl.style.fontSize = `${best.toFixed(1)}px`;
  }

  function applyVisuals({ forceText = true } = {}) {
    const pal = resolvePalette(state.accent, PAPER);
    applyPalette(board, pal);
    board.dataset.ratio = state.ratio;

    const photo = PHOTOS[state.photo] || PHOTOS.courtyard;
    if (photoImg && photoImg.getAttribute('src') !== photo.src) {
      photoImg.setAttribute('src', photo.src);
    }
    photoImg.style.objectPosition = `${state.fx.toFixed(1)}% ${state.fy.toFixed(1)}%`;
    scrimLayer.style.opacity = state.scrim.toFixed(2);

    const half = state.boxW / 2;
    state.boxX = clamp(state.boxX, half + 3, 100 - half - 3);
    card.style.left = `${state.boxX.toFixed(2)}%`;
    card.style.top = `${state.boxY.toFixed(2)}%`;
    card.style.width = `${state.boxW.toFixed(1)}%`;
    card.dataset.align = state.align;
    card.classList.toggle('is-selected', selected);

    for (const el of card.querySelectorAll('[data-poster-field]')) {
      const k = el.dataset.posterField;
      if (k in state && (forceText || document.activeElement !== el)) {
        el.textContent = state[k];
      }
    }

    syncDock();
    fitTitle();
    positionToolbar();
    return pal;
  }

  function syncDock() {
    if (!dock) return;
    for (const b of dock.querySelectorAll('[data-ratio]')) {
      const on = b.dataset.ratio === state.ratio;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    const norm = normalizeHex(state.accent);
    for (const sw of dock.querySelectorAll('.swatch[data-accent]')) {
      const on = normalizeHex(sw.dataset.accent) === norm;
      sw.classList.toggle('on', on);
      sw.setAttribute('aria-pressed', String(on));
    }
    const inp = dock.querySelector('#poster-brand-input');
    if (inp && document.activeElement !== inp) inp.value = norm || PALETTES.moss;
  }

  function showGuides(gx, gy) {
    if (guideX) {
      guideX.hidden = gx === null;
      if (gx !== null) guideX.style.left = `${gx}%`;
    }
    if (guideY) {
      guideY.hidden = gy === null;
      if (gy !== null) guideY.style.top = `${gy}%`;
    }
  }

  function showReadout(text) {
    if (!readout) return;
    readout.textContent = text;
    readout.classList.add('show');
  }

  function hideReadout() {
    if (readout) readout.classList.remove('show');
  }

  function positionToolbar() {
    if (!toolbar) return;
    if (!selected || activeDrag) {
      toolbar.hidden = true;
      return;
    }
    toolbar.hidden = false;
    const mr = mat.getBoundingClientRect();
    const cr = card.getBoundingClientRect();
    const tbW = toolbar.offsetWidth || 260;
    const left = clamp(cr.left - mr.left + cr.width / 2 - tbW / 2, 12, Math.max(12, mr.width - tbW - 12));
    const top = cr.top - mr.top > 56
      ? cr.top - mr.top - 46
      : Math.min(mr.height - 50, cr.bottom - mr.top + 10);
    toolbar.style.left = `${Math.round(left)}px`;
    toolbar.style.top = `${Math.round(top)}px`;

    for (const b of toolbar.querySelectorAll('[data-align]')) {
      b.setAttribute('aria-pressed', String(b.dataset.align === state.align));
    }
    for (const b of toolbar.querySelectorAll('[data-pphoto]')) {
      b.setAttribute('aria-pressed', String(b.dataset.pphoto === state.photo));
    }
  }

  function undo() {
    flushTyping();
    if (activeDrag) { activeDrag.cancel(); return true; }
    if (!past.length) return false;
    future.push(clone(state));
    state = sanitize(past.pop());
    save();
    layoutBoard();
    applyVisuals({ forceText: true });
    notifyHistory();
    Sound.play('paper');
    announce('Undone on poster.');
    return true;
  }

  function redo() {
    flushTyping();
    if (!future.length) return false;
    past.push(clone(state));
    state = sanitize(future.pop());
    save();
    layoutBoard();
    applyVisuals({ forceText: true });
    notifyHistory();
    Sound.play('paper');
    announce('Redone on poster.');
    return true;
  }

  function reset() {
    flushTyping();
    const prev = clone(state);
    state = defaultState();
    selected = false;
    pushHistory(prev);
    layoutBoard();
    applyVisuals({ forceText: true });
    Sound.play('paper');
    toast('Poster restored to default.');
  }

  // Drag headline card directly with magnetic snap guides (6.5%, 50%, 93.5%)
  card.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ev.target.closest('#poster-resize')) {
      ev.preventDefault();
      startCardResize(ev);
      return;
    }
    if (!selected) {
      selected = true;
      card.classList.add('is-selected');
      positionToolbar();
    }
    if (ev.target.closest('.editable') && document.activeElement === ev.target.closest('.editable')) return;

    const startSnap = clone(state);
    const br = board.getBoundingClientRect();
    const startX = ev.clientX;
    const startY = ev.clientY;
    const initBoxX = state.boxX;
    const initBoxY = state.boxY;
    let lastSnap = '';

    const cancel = watchDrag(ev, {
      onStart: () => {
        activeDrag = { kind: 'card', cancel };
        card.classList.add('is-dragging');
        positionToolbar();
        Sound.play('lift');
      },
      onMove: (mv) => {
        const half = state.boxW / 2;
        let nx = clamp(initBoxX + ((mv.clientX - startX) / br.width) * 100, half + 3, 100 - half - 3);
        let ny = clamp(initBoxY + ((mv.clientY - startY) / br.height) * 100, 22, 84);
        let gx = null, gy = null;

        for (const t of SNAP_PCT) {
          if (Math.abs(nx - t) < SNAP_TOL) { nx = t; gx = t; break; }
        }
        for (const t of [28, 50, 76]) {
          if (Math.abs(ny - t) < SNAP_TOL) { ny = t; gy = t; break; }
        }
        const snapKey = `${gx ?? ''}:${gy ?? ''}`;
        if ((gx !== null || gy !== null) && snapKey !== lastSnap) {
          Sound.play('tick');
        }
        lastSnap = snapKey;

        state.boxX = nx;
        state.boxY = ny;
        card.style.left = `${nx.toFixed(2)}%`;
        card.style.top = `${ny.toFixed(2)}%`;
        showGuides(gx, gy);
        showReadout(gx === 50 ? 'Centered horizontally' : `${Math.round(nx)}%, ${Math.round(ny)}%`);
      },
      onFinish: (commit) => {
        activeDrag = null;
        card.classList.remove('is-dragging');
        showGuides(null, null);
        hideReadout();
        if (!commit) {
          state = startSnap;
          applyVisuals({ forceText: false });
          return;
        }
        pushHistory(startSnap);
        positionToolbar();
        Sound.play('plop');
        const cr = card.getBoundingClientRect();
        motes(cr.left + cr.width / 2, cr.top + cr.height / 2, { count: 6, burst: 38 });
      },
    });
  });

  // Corner width resize handle on the headline lockup
  function startCardResize(ev) {
    const startSnap = clone(state);
    const br = board.getBoundingClientRect();
    const startX = ev.clientX;
    const initW = state.boxW;

    const cancel = watchDrag(ev, {
      onStart: () => {
        activeDrag = { kind: 'resize', cancel };
        positionToolbar();
        Sound.play('lift');
      },
      onMove: (mv) => {
        const dxPct = ((mv.clientX - startX) / br.width) * 200;
        let nextW = clamp(initW + dxPct, 54, 94);
        if (Math.abs(nextW - 86) < 1.8) nextW = 86;
        state.boxW = nextW;
        const half = nextW / 2;
        state.boxX = clamp(state.boxX, half + 3, 100 - half - 3);
        card.style.width = `${nextW.toFixed(1)}%`;
        card.style.left = `${state.boxX.toFixed(2)}%`;
        fitTitle();
        showReadout(`Width ${Math.round(nextW)}%`);
      },
      onFinish: (commit) => {
        activeDrag = null;
        hideReadout();
        if (!commit) {
          state = startSnap;
          applyVisuals({ forceText: false });
          return;
        }
        pushHistory(startSnap);
        positionToolbar();
        Sound.play('plop');
      },
    });
  }

  // Drag photo backdrop to move focal point (preserved across all 4 formats!)
  photoLayer.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ev.target.closest('#poster-card')) return;
    if (selected) {
      selected = false;
      card.classList.remove('is-selected');
      positionToolbar();
    }
    const startSnap = clone(state);
    const br = board.getBoundingClientRect();
    const startX = ev.clientX;
    const startY = ev.clientY;
    const initFx = state.fx;
    const initFy = state.fy;

    const cancel = watchDrag(ev, {
      onStart: () => {
        activeDrag = { kind: 'focal', cancel };
        photoLayer.classList.add('is-dragging');
        Sound.play('lift');
      },
      onMove: (mv) => {
        state.fx = clamp(initFx - ((mv.clientX - startX) / br.width) * 110, 0, 100);
        state.fy = clamp(initFy - ((mv.clientY - startY) / br.height) * 110, 0, 100);
        photoImg.style.objectPosition = `${state.fx.toFixed(1)}% ${state.fy.toFixed(1)}%`;
        showReadout(`Focal ${Math.round(state.fx)}%, ${Math.round(state.fy)}%`);
      },
      onFinish: (commit) => {
        activeDrag = null;
        photoLayer.classList.remove('is-dragging');
        hideReadout();
        if (!commit) {
          state = startSnap;
          applyVisuals({ forceText: false });
          return;
        }
        pushHistory(startSnap);
        Sound.play('plop');
      },
    });
  });

  // Clicking mat outside board deselects
  mat.addEventListener('pointerdown', (ev) => {
    if (!ev.target.closest('#poster-card') && !ev.target.closest('#poster-toolbar')) {
      if (selected) {
        selected = false;
        card.classList.remove('is-selected');
        positionToolbar();
      }
    }
  });

  // Inline text editing on the poster
  card.addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-poster-field]');
    if (!el) return;
    if (!typingBefore) typingBefore = clone(state);
    const k = el.dataset.posterField;
    state[k] = (el.textContent || '').replace(/\s+/g, ' ').slice(0, 180);
    if (k === 'title') fitTitle();
    clearTimeout(typingTimer);
    typingTimer = setTimeout(flushTyping, 1200);
    save();
  });

  card.addEventListener('blur', (ev) => {
    if (ev.target.closest('[data-poster-field]')) flushTyping();
  }, true);

  // Floating micro-toolbar actions
  if (toolbar) {
    toolbar.addEventListener('click', (ev) => {
      const alignBtn = ev.target.closest('[data-align]');
      if (alignBtn) {
        const prev = clone(state);
        state.align = alignBtn.dataset.align;
        pushHistory(prev);
        applyVisuals({ forceText: false });
        Sound.play('pick');
        return;
      }
      const photoBtn = ev.target.closest('[data-pphoto]');
      if (photoBtn) {
        const prev = clone(state);
        state.photo = photoBtn.dataset.pphoto;
        pushHistory(prev);
        applyVisuals({ forceText: false });
        Sound.play('paper');
        return;
      }
      if (ev.target.closest('[data-poster-snap]')) {
        const prev = clone(state);
        state.boxX = 50;
        state.boxY = 76;
        state.boxW = 86;
        pushHistory(prev);
        applyVisuals({ forceText: false });
        Sound.play('tick');
      }
    });
  }

  // Real full-resolution PNG export rendered from the exact same semantic model
  async function exportPng() {
    const R = RATIOS[state.ratio];
    const [W, H] = R.out;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    const pal = resolvePalette(state.accent, PAPER);

    // Ensure image loaded
    let img = exportImgCache[state.photo];
    if (!img || !img.complete || !img.naturalWidth) {
      img = new Image();
      img.src = (PHOTOS[state.photo] || PHOTOS.courtyard).src;
      await new Promise((res) => { img.onload = res; img.onerror = res; });
    }

    // Background photo with preserved focal point (fx, fy)
    ctx.fillStyle = '#e7decb';
    ctx.fillRect(0, 0, W, H);
    if (img.naturalWidth && img.naturalHeight) {
      const ir = img.naturalWidth / img.naturalHeight;
      const br = W / H;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (ir > br) {
        sw = img.naturalHeight * br;
        sx = (img.naturalWidth - sw) * (state.fx / 100);
      } else {
        sh = img.naturalWidth / br;
        sy = (img.naturalHeight - sh) * (state.fy / 100);
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    }

    // Adaptive photo scrim
    const scrimGrad = ctx.createLinearGradient(0, H * 0.25, 0, H);
    scrimGrad.addColorStop(0, 'rgba(26, 20, 14, 0)');
    scrimGrad.addColorStop(1, `rgba(26, 20, 14, ${state.scrim.toFixed(2)})`);
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, 0, W, H);

    // Draw typography card using exact normalized coordinates
    const cw = Math.round(W * (state.boxW / 100));
    const pad = Math.round(W * 0.048);
    const innerW = cw - pad * 2;
    const alignCenter = state.align === 'center';

    // Exact binary-search title fit at export resolution
    const titleWords = state.title.trim().split(/\s+/).filter(Boolean);
    const wrapTitle = (px) => {
      ctx.font = `600 ${px}px "Cormorant Garamond", Georgia, serif`;
      const lines = [];
      let cur = '';
      for (const w of titleWords) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width <= innerW || !cur) cur = test;
        else { lines.push(cur); cur = w; }
      }
      if (cur) lines.push(cur);
      return lines;
    };
    const maxTitlePx = Math.round(cw * (state.ratio === 'story' ? 0.14 : 0.12));
    let lo = 42, hi = maxTitlePx, tSize = lo, tLines = wrapTitle(lo);
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      const ls = wrapTitle(mid);
      const mw = Math.max(0, ...ls.map((l) => ctx.measureText(l).width));
      if (ls.length <= 3 && mw <= innerW + 2) { tSize = mid; tLines = ls; lo = mid; }
      else hi = mid;
    }

    const kickerPx = Math.round(W * 0.023);
    const subPx = Math.round(W * 0.032);
    const metaPx = Math.round(W * 0.023);
    ctx.font = `400 ${subPx}px "Newsreader", Georgia, serif`;
    const subLines = wrapLines(ctx, state.sub, innerW, 2);
    const titleH = tLines.length * (tSize * 1.08);
    const subH = subLines.length * (subPx * 1.38);
    const ch = Math.round(pad * 2 + kickerPx * 1.7 + titleH + subPx * 0.55 + subH + metaPx * 2.4);
    const cx = Math.round(W * (state.boxX / 100) - cw / 2);
    const cy = clamp(Math.round(H * (state.boxY / 100) - ch / 2), Math.round(H * 0.04), H - ch - Math.round(H * 0.04));

    ctx.save();
    ctx.shadowColor = 'rgba(42, 30, 18, 0.24)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = PAPER;
    roundRect(ctx, cx, cy, cw, ch, Math.round(W * 0.022));
    ctx.fill();
    ctx.restore();

    const tx = alignCenter ? cx + cw / 2 : cx + pad;
    ctx.textAlign = alignCenter ? 'center' : 'left';
    ctx.textBaseline = 'top';

    let y = cy + pad;
    ctx.fillStyle = pal.accentStrong;
    ctx.font = `600 ${kickerPx}px "Instrument Sans", system-ui, sans-serif`;
    ctx.fillText(state.kicker, tx, y);
    y += kickerPx * 1.7;

    ctx.fillStyle = INK;
    ctx.font = `600 ${Math.round(tSize)}px "Cormorant Garamond", Georgia, serif`;
    for (const line of tLines) {
      ctx.fillText(line, tx, y);
      y += tSize * 1.08;
    }
    y += subPx * 0.45;

    ctx.fillStyle = '#5a4d3f';
    ctx.font = `400 ${subPx}px "Newsreader", Georgia, serif`;
    for (const line of subLines) {
      ctx.fillText(line, tx, y);
      y += subPx * 1.38;
    }
    y += metaPx * 0.55;

    ctx.strokeStyle = 'rgba(74, 52, 30, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + pad, y);
    ctx.lineTo(cx + cw - pad, y);
    ctx.stroke();
    y += metaPx * 0.9;

    ctx.fillStyle = '#756656';
    ctx.font = `500 ${metaPx}px "Instrument Sans", system-ui, sans-serif`;
    ctx.fillText(state.meta, tx, y);

    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bloom-poster-${state.ratio}-${W}x${H}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    Sound.play('publish');
    toast(`Exported ${W} x ${H} PNG (${Math.round(blob.size / 1024)} KB).`);
    return { width: W, height: H, bytes: blob.size };
  }

  function runBreakTest() {
    const prev = clone(state);
    state.accent = '#ff00d8'; // solver softens neon magenta & enforces >= 4.6:1 contrast
    state.title = 'Form, Daylight, Hand-Thrown Stoneware, and Quiet Coastal Editions in Portland';
    state.scrim = 0.46;
    pushHistory(prev);
    const pal = applyVisuals({ forceText: true });
    Sound.play('chime');
    toast(`Repaired neon brand to ${pal.contrast.toFixed(1)}:1 and refitted headline.`, {
      actionLabel: 'Undo',
      onAction: undo,
    });
  }

  // Dock actions
  if (dock) {
    dock.addEventListener('click', (ev) => {
      const ratioBtn = ev.target.closest('[data-ratio]');
      if (ratioBtn) {
        const next = ratioBtn.dataset.ratio;
        if (next === state.ratio) return;
        const prev = clone(state);
        state.ratio = next;
        pushHistory(prev);
        layoutBoard();
        applyVisuals({ forceText: false });
        growIn(board, 'card');
        Sound.play('paper');
        announce(`Switched poster to ${RATIOS[next].dims}.`);
        return;
      }
      const sw = ev.target.closest('.swatch[data-accent]');
      if (sw) {
        const prev = clone(state);
        state.accent = sw.dataset.accent;
        state.paletteName = sw.dataset.name || null;
        pushHistory(prev);
        applyVisuals({ forceText: false });
        const r = sw.getBoundingClientRect();
        glint(r.left + r.width / 2, r.top + r.height / 2);
        Sound.play('pick');
        return;
      }
      if (ev.target.closest('#poster-break')) { runBreakTest(); return; }
      if (ev.target.closest('#poster-export')) { void exportPng(); return; }
    });

    const brandInput = dock.querySelector('#poster-brand-input');
    if (brandInput) {
      let before = null;
      brandInput.addEventListener('focus', () => { before = clone(state); });
      brandInput.addEventListener('input', () => {
        const norm = normalizeHex(brandInput.value);
        if (!norm) return;
        state.accent = norm;
        state.paletteName = null;
        applyVisuals({ forceText: false });
      });
      brandInput.addEventListener('change', () => {
        if (before) { pushHistory(before); before = null; }
        Sound.play('tick');
      });
    }
  }

  const ro = new ResizeObserver(() => layoutBoard());
  ro.observe(mat);

  layoutBoard();
  applyVisuals({ forceText: true });
  notifyHistory();

  return {
    undo,
    redo,
    reset,
    exportPng,
    setRatio(r) {
      if (!(r in RATIOS)) return;
      const prev = clone(state);
      state.ratio = r;
      pushHistory(prev);
      layoutBoard();
      applyVisuals({ forceText: false });
    },
    onShow() {
      layoutBoard();
      applyVisuals({ forceText: false });
      notifyHistory();
    },
    onHide() {
      flushTyping();
      selected = false;
      card.classList.remove('is-selected');
      positionToolbar();
    },
    getState: () => clone(state),
    getHistory: () => ({ canUndo: past.length > 0, canRedo: future.length > 0 }),
    triggerBreak: runBreakTest,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxW, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW || !cur) {
      cur = next;
    } else if (lines.length < maxLines - 1) {
      lines.push(cur);
      cur = w;
    } else {
      cur = truncateCanvas(ctx, next, maxW);
      break;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

function truncateCanvas(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 4 && ctx.measureText(s + '...').width > maxW) s = s.slice(0, -1);
  return s + '...';
}
