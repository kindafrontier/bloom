// The live website canvas: direct manipulation, a solver behind every edit,
// one-step undo, and a beauty layer that stays out of the way.

import { resolvePalette, applyPalette, resolveInk, contrast, normalizeHex, BOTANICAL, PAPER, INK } from './palette.js';
import { Sound } from './sound.js';
import { growIn, flip, petals, glint, leaf, reduced, sleep } from './motion.js';
import { status, pulse } from './ui.js';

const STORAGE_KEY = 'bloom.demo.site.v2';
const PHOTO_MIN = 32;
const PHOTO_MAX = 52;
const PHOTO_DETENT = 42;
const BUBBLE = 42;

const SEEDS = {
  quiet: {
    label: 'Quiet',
    swatch: 'moss',
    accent: BOTANICAL.moss,
    title: 'A small church with a wide table.',
    lead: 'Come as you are. Coffee is on, the kids have a place, and there is always room for one more chair.',
  },
  harvest: {
    label: 'Harvest',
    swatch: 'honey',
    accent: BOTANICAL.honey,
    title: 'There is a seat here for you.',
    lead: 'Good food, old songs, and people who will learn your name before the coffee goes cold.',
  },
  morning: {
    label: 'Morning',
    swatch: 'morning',
    accent: BOTANICAL.morning,
    title: 'Sunday mornings, made gentle.',
    lead: 'A quiet hour, a clear word, and room to breathe before the week begins again.',
  },
};

const EXTRAS = {
  give: {
    title: 'Give',
    heading: 'Give with a cheerful hand',
    body: 'Every gift keeps the pantry full and the lights on for the next family that walks in.',
    cta: 'Give online',
  },
  announce: {
    title: 'Announcements',
    heading: 'News from the porch',
    body: 'The fall supper is on the fifteenth. Bring a dish if you can, and a chair if you think of it.',
    cta: 'See the calendar',
  },
};

const LONG_TITLE = 'A small church with a wide table and a warm welcome for every single neighbor, traveler, and friend who comes through the door.';

const GRIP_SVG = '<svg viewBox="0 0 12 16" aria-hidden="true"><g fill="currentColor"><circle cx="3.5" cy="4" r="1.5"/><circle cx="8.5" cy="4" r="1.5"/><circle cx="3.5" cy="8" r="1.5"/><circle cx="8.5" cy="8" r="1.5"/><circle cx="3.5" cy="12" r="1.5"/><circle cx="8.5" cy="12" r="1.5"/></g></svg>';

let els = {};
let state = null;
let past = [];
let future = [];
let typing = null;
let brandBefore = null;
let activeDrag = null;
let busy = false;
let suppressChipClick = false;
let breakTimer = 0;

const clone = (v) => JSON.parse(JSON.stringify(v));
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const widthClamp = (w) => clamp(Math.round(w), PHOTO_MIN, PHOTO_MAX);

function freshState() {
  return {
    palette: { name: 'moss', accent: BOTANICAL.moss },
    order: ['hero', 'week', 'visit'],
    title: SEEDS.quiet.title,
    lead: SEEDS.quiet.lead,
    seed: 'quiet',
    photoPlaced: false,
    photoWidth: PHOTO_DETENT,
    ink: INK,
  };
}

function validState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const base = freshState();
  const order = Array.isArray(raw.order) ? raw.order.filter((id) => id === 'hero' || id === 'week' || id === 'visit' || id in EXTRAS) : base.order;
  const unique = [...new Set(order)];
  for (const must of ['hero', 'week', 'visit']) if (!unique.includes(must)) unique.push(must);
  return {
    palette: raw.palette && normalizeHex(raw.palette.accent) ? { name: raw.palette.name ?? null, accent: normalizeHex(raw.palette.accent) } : base.palette,
    order: unique,
    title: typeof raw.title === 'string' ? raw.title.slice(0, 400) : base.title,
    lead: typeof raw.lead === 'string' ? raw.lead.slice(0, 800) : base.lead,
    seed: raw.seed in SEEDS ? raw.seed : 'quiet',
    photoPlaced: Boolean(raw.photoPlaced),
    photoWidth: widthClamp(Number(raw.photoWidth) || PHOTO_DETENT),
    ink: normalizeHex(raw.ink) || INK,
  };
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* keep going without storage */ }
}

function load() {
  try {
    if (new URLSearchParams(location.search).has('fresh')) { localStorage.removeItem(STORAGE_KEY); return freshState(); }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = validState(JSON.parse(raw));
      if (s) return s;
    }
  } catch { /* ignore corrupt drafts */ }
  return freshState();
}

function updateHistoryButtons() {
  if (!els.undo) return;
  els.undo.disabled = busy || past.length === 0;
  els.redo.disabled = busy || future.length === 0;
}

function pushHistory(before) {
  if (JSON.stringify(before) === JSON.stringify(state)) { save(); return false; }
  past.push(before);
  if (past.length > 80) past.shift();
  future.length = 0;
  updateHistoryButtons();
  save();
  return true;
}

function finishTyping() {
  if (!typing) return;
  const { before, timer } = typing;
  clearTimeout(timer);
  typing = null;
  pushHistory(before);
}

function cancelActiveDrag() {
  if (activeDrag) activeDrag.cancel();
}

/* ---------- applying state ---------- */

function applyTitle() {
  const scale = Math.max(0.56, Math.min(1, Math.sqrt(34 / Math.max(10, (state.title || '').trim().length))));
  els.site.style.setProperty('--title-scale', scale.toFixed(3));
  els.titleEl.setAttribute('data-scale', scale.toFixed(2));
  return scale;
}

function markSwatch(accent) {
  const norm = normalizeHex(accent);
  for (const b of els.swatches.querySelectorAll('.swatch')) {
    const on = normalizeHex(b.dataset.accent) === norm;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}

function applyPaletteState() {
  const res = resolvePalette(state.palette.accent, PAPER);
  applyPalette(els.site, res);
  markSwatch(state.palette.accent);
  if (document.activeElement !== els.brandInput) els.brandInput.value = normalizeHex(state.palette.accent) || BOTANICAL.moss;
  els.site.dataset.palette = state.palette.name || 'custom';
  return res;
}

function applyInkState() {
  const ink = resolveInk(state.ink, PAPER);
  els.site.style.setProperty('--site-ink', ink);
  return ink;
}

function markSeeds() {
  for (const b of els.seeds.querySelectorAll('.seed')) {
    const seed = SEEDS[b.dataset.seed];
    const on = Boolean(seed) && seed.swatch === state.palette.name;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}

function applyPhotoWidth({ showBubble = false } = {}) {
  state.photoWidth = widthClamp(state.photoWidth);
  els.heroGrid.style.setProperty('--photo-w', `${state.photoWidth}%`);
  const balanced = Math.abs(state.photoWidth - PHOTO_DETENT) < 0.75;
  els.bubble.textContent = balanced ? `${PHOTO_DETENT}% · Balanced` : `${state.photoWidth}%`;
  els.photoGrip.setAttribute('aria-valuenow', String(state.photoWidth));
  els.photoGrip.setAttribute('aria-valuetext', `${state.photoWidth} percent${balanced ? ', balanced' : ''}`);
  if (showBubble) {
    els.heroPhoto.classList.add('show-bubble');
    clearTimeout(applyPhotoWidth._t);
    applyPhotoWidth._t = setTimeout(() => els.heroPhoto.classList.remove('show-bubble'), 1100);
  }
}

function applyPhoto({ animate = false } = {}) {
  els.visit.classList.toggle('has-photo', state.photoPlaced);
  els.visit.classList.remove('dropping');
  els.visitPhoto.hidden = !state.photoPlaced;
  els.photoChip.classList.toggle('used', state.photoPlaced);
  els.photoChip.setAttribute('aria-disabled', String(state.photoPlaced));
  els.photoChipNote.textContent = state.photoPlaced ? 'placed beside the words' : 'drag onto the paragraph';
  els.trayNote.textContent = state.photoPlaced
    ? 'The paragraph kept every word. Undo or the remove button puts the photo back.'
    : 'Drop it on Visit. The words stay exactly where they are.';
  if (animate && state.photoPlaced) growIn(els.visitPhoto, 'photo');
}

function createExtraBlock(kind) {
  const spec = EXTRAS[kind];
  const section = document.createElement('section');
  section.className = 'blk blk-extra';
  section.dataset.id = kind;
  section.dataset.title = spec.title;
  section.innerHTML = `
    <div class="blk-bar">
      <button class="grip" type="button" aria-label="Move the ${spec.title} section. Arrow up and down reorder.">${GRIP_SVG}</button>
      <span class="blk-name">${spec.title}</span>
      <span class="blk-hint">drag to move</span>
    </div>
    <div class="extra-grid">
      <div class="extra-copy">
        <h3 class="site-h3">${spec.heading}</h3>
        <p>${spec.body}</p>
      </div>
      <span class="site-btn">${spec.cta}</span>
    </div>`;
  wireBlock(section);
  return section;
}

function applyOrder(order, { animate = false } = {}) {
  // Make sure extra blocks exist.
  for (const id of order) {
    if (!(id in EXTRAS)) continue;
    if (!els.site.querySelector(`:scope > .blk[data-id="${id}"]`)) els.site.appendChild(createExtraBlock(id));
  }
  // Drop blocks that are no longer in the order.
  for (const blk of [...els.site.querySelectorAll(':scope > .blk')]) {
    if (!order.includes(blk.dataset.id)) blk.remove();
  }
  const seam = els.site.querySelector(':scope > .seam');
  if (seam) seam.remove();
  const arrange = () => {
    for (const id of order) {
      const blk = els.site.querySelector(`:scope > .blk[data-id="${id}"]`);
      if (blk) els.site.appendChild(blk);
    }
  };
  if (animate) flip(els.site, '.blk', arrange);
  else arrange();
}

function render({ force = false, animate = false } = {}) {
  applyOrder(state.order, { animate });
  if (force || document.activeElement !== els.titleEl) els.titleEl.textContent = state.title;
  if (force || document.activeElement !== els.leadEl) els.leadEl.textContent = state.lead;
  applyTitle();
  applyInkState();
  applyPaletteState();
  applyPhotoWidth();
  applyPhoto();
  markSeeds();
  updateHistoryButtons();
}

/* ---------- history ---------- */

function undo() {
  if (busy) return;
  cancelActiveDrag();
  if (document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();
  finishTyping();
  if (!past.length) { status('Nothing to undo.'); return; }
  future.push(clone(state));
  state = past.pop();
  render({ force: true });
  pulse(els.undo);
  Sound.play('paper');
  status('Undone. The page is exactly as it was.');
}

function redo() {
  if (busy) return;
  cancelActiveDrag();
  if (document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();
  finishTyping();
  if (!future.length) { status('Nothing to redo.'); return; }
  past.push(clone(state));
  state = future.pop();
  render({ force: true });
  pulse(els.redo);
  Sound.play('paper');
  status('Redone. Forward again.');
}

/* ---------- text editing ---------- */

function startTyping(field, before) {
  if (typing && typing.field === field) {
    clearTimeout(typing.timer);
  } else {
    finishTyping();
    typing = { field, before, timer: 0 };
  }
  typing.timer = setTimeout(finishTyping, 1200);
}

function wireTextEditing() {
  const fields = [
    { el: els.titleEl, key: 'title', fit: true, single: true },
    { el: els.leadEl, key: 'lead', fit: false, single: false },
  ];
  for (const f of fields) {
    f.el.addEventListener('input', () => {
      if (busy) return;
      const before = typing && typing.field === f.key ? typing.before : clone(state);
      state[f.key] = f.el.textContent.replace(/\s+/g, ' ').trim() || (f.key === 'title' ? 'Untitled' : '');
      startTyping(f.key, before);
      if (f.fit) {
        const scale = applyTitle();
        const pct = Math.round(scale * 100);
        status(pct < 99 ? `Title auto-fit to ${pct}%. It wraps and never clips.` : 'Title edits saved. One undo restores the words.');
      } else {
        status('Words saved. One undo restores the paragraph.');
      }
    });
    f.el.addEventListener('keydown', (e) => {
      if (f.single && e.key === 'Enter') { e.preventDefault(); f.el.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); f.el.blur(); }
    });
    f.el.addEventListener('blur', () => finishTyping());
  }
}

/* ---------- drag ghosts ---------- */

function makeGhost(kind, label = '') {
  const el = document.createElement('div');
  el.className = `drag-ghost ${kind}`;
  if (kind === 'photo') {
    const img = document.createElement('img');
    img.src = 'assets/photos/table.webp';
    img.alt = '';
    el.appendChild(img);
    const span = document.createElement('span');
    span.textContent = 'Coffee table photo';
    el.appendChild(span);
  } else {
    el.innerHTML = GRIP_SVG;
    const span = document.createElement('span');
    span.textContent = label;
    el.appendChild(span);
  }
  document.body.appendChild(el);
  return el;
}

function placeGhost(el, x, y, rot = -2) {
  el.style.transform = `translate3d(${x + 12}px, ${y - 20}px, 0) rotate(${rot}deg)`;
}

/* ---------- section reorder ---------- */

function wireBlock(blk) {
  const grip = blk.querySelector('.grip[data-grip], .grip');
  if (!grip) return;
  grip.addEventListener('pointerdown', (ev) => gripDown(ev, blk, grip));
  grip.addEventListener('keydown', (ev) => gripKey(ev, blk, grip));
}

function gripKey(ev, blk, grip) {
  if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
  if (busy || activeDrag) return;
  ev.preventDefault();
  const dir = ev.key === 'ArrowUp' ? -1 : 1;
  const ids = state.order.slice();
  const i = ids.indexOf(blk.dataset.id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) { status(dir < 0 ? 'Already at the top.' : 'Already at the bottom.'); return; }
  const before = clone(state);
  [ids[i], ids[j]] = [ids[j], ids[i]];
  state.order = ids;
  finishTyping();
  applyOrder(ids, { animate: true });
  pushHistory(before);
  Sound.play('detent');
  const r = grip.getBoundingClientRect ? grip.getBoundingClientRect() : null;
  if (r) glint(r.left + r.width / 2, r.top + r.height / 2);
  status(`${blk.dataset.title || 'Section'} moved ${dir < 0 ? 'up' : 'down'}. One undo restores the page.`);
  grip.focus();
}

function gripDown(ev, blk, grip) {
  if (busy || activeDrag) return;
  if (ev.pointerType === 'mouse' && ev.button !== 0) return;
  ev.preventDefault();
  const id = blk.dataset.id;
  const title = blk.dataset.title || 'Section';
  const before = clone(state);
  const originalOrder = state.order.slice();
  const start = { x: ev.clientX, y: ev.clientY };
  const pid = ev.pointerId;
  let active = false;
  let previewOrder = state.order.slice();
  const ghost = makeGhost('section', title);
  const seam = document.createElement('div');
  seam.className = 'seam';
  const abort = new AbortController();
  const { signal } = abort;

  const cleanup = () => {
    abort.abort();
    ghost.remove();
    seam.remove();
    blk.classList.remove('is-dragging');
    document.body.classList.remove('is-dragging');
    activeDrag = null;
  };

  const cancel = () => {
    if (!active) { cleanup(); return; }
    active = false;
    finishTypingGuard();
    ghost.remove();
    blk.classList.remove('is-dragging');
    document.body.classList.remove('is-dragging');
    seam.remove();
    abort.abort();
    if (previewOrder.join() !== originalOrder.join()) {
      flip(els.site, '.blk', () => {
        for (const oid of originalOrder) {
          const b = els.site.querySelector(`:scope > .blk[data-id="${oid}"]`);
          if (b) els.site.appendChild(b);
        }
      });
    }
    activeDrag = null;
    status('Move cancelled. Nothing changed.');
  };

  const move = (e) => {
    if (e.pointerId !== pid) return;
    if (!active) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4) return;
      active = true;
      activeDrag = { cancel };
      blk.classList.add('is-dragging');
      document.body.classList.add('is-dragging');
      els.site.insertBefore(seam, blk);
      Sound.play('pickup');
    }
    e.preventDefault();
    placeGhost(ghost, e.clientX, e.clientY);
    const others = [...els.site.querySelectorAll(':scope > .blk')].filter((b) => b !== blk && b !== seam);
    let ref = null;
    for (const b of others) {
      const r = b.getBoundingClientRect();
      if (e.clientY < r.top + r.height / 2) { ref = b; break; }
    }
    const ids = others.map((b) => b.dataset.id);
    const idx = ref ? ids.indexOf(ref.dataset.id) : ids.length;
    ids.splice(idx, 0, id);
    if (ids.join() !== previewOrder.join()) {
      previewOrder = ids;
      flip(els.site, '.blk', () => {
        if (ref) els.site.insertBefore(seam, ref); else els.site.appendChild(seam);
        els.site.insertBefore(blk, seam);
      });
    }
  };

  const up = (e) => {
    if (e.pointerId !== pid) return;
    if (!active) { cleanup(); return; }
    active = false;
    ghost.remove();
    blk.classList.remove('is-dragging');
    document.body.classList.remove('is-dragging');
    seam.remove();
    abort.abort();
    activeDrag = null;
    if (previewOrder.join() !== originalOrder.join()) {
      state.order = previewOrder.slice();
      pushHistory(before);
      Sound.play('drop');
      petals(e.clientX, e.clientY, { count: 8 });
      status(`${title} moved. One undo restores the page.`);
    } else {
      status('Nothing moved.');
    }
  };

  window.addEventListener('pointermove', move, { passive: false, signal });
  window.addEventListener('pointerup', up, { signal });
  window.addEventListener('pointercancel', cancel, { signal });
  window.addEventListener('blur', cancel, { signal });
}

function finishTypingGuard() {
  if (document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();
}

/* ---------- photo resize ---------- */

function wirePhotoResize() {
  const grip = els.photoGrip;
  grip.setAttribute('role', 'slider');
  grip.setAttribute('aria-valuemin', String(PHOTO_MIN));
  grip.setAttribute('aria-valuemax', String(PHOTO_MAX));

  grip.addEventListener('pointerdown', (ev) => {
    if (busy || activeDrag) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (els.frame.dataset.device === 'phone') return;
    ev.preventDefault();
    const before = clone(state);
    const startX = ev.clientX;
    const startW = state.photoWidth;
    const gridW = Math.max(120, els.heroGrid.getBoundingClientRect().width);
    const pid = ev.pointerId;
    let active = false;
    let snappedBefore = Math.abs(startW - PHOTO_DETENT) < 0.6;
    const abort = new AbortController();
    const { signal } = abort;

    const cleanup = () => {
      abort.abort();
      els.heroPhoto.classList.remove('resizing');
      activeDrag = null;
    };

    const cancel = () => {
      if (active) {
        state.photoWidth = startW;
        applyPhotoWidth();
      }
      cleanup();
      status('Resize cancelled. Nothing changed.');
    };

    const move = (e) => {
      if (e.pointerId !== pid) return;
      if (!active) {
        if (Math.abs(e.clientX - startX) < 2) return;
        active = true;
        activeDrag = { cancel: cancel };
        els.heroPhoto.classList.add('resizing');
        Sound.play('pickup');
      }
      e.preventDefault();
      let w = clamp(startW + ((e.clientX - startX) / gridW) * 100, PHOTO_MIN, PHOTO_MAX);
      const snap = Math.abs(w - PHOTO_DETENT) < 1.3;
      if (snap) w = PHOTO_DETENT;
      state.photoWidth = widthClamp(w);
      applyPhotoWidth();
      if (snap && !snappedBefore) {
        snappedBefore = true;
        Sound.play('detent');
        const r = els.heroPhoto.getBoundingClientRect();
        glint(r.right - 26, r.bottom - 22);
      }
      if (!snap) snappedBefore = false;
    };

    const up = (e) => {
      if (e.pointerId !== pid) return;
      if (!active) { cleanup(); return; }
      const w = state.photoWidth;
      const snapped = Math.abs(w - PHOTO_DETENT) < 0.6;
      cleanup();
      applyPhotoWidth({ showBubble: true });
      if (Math.abs(w - startW) >= 0.5) {
        pushHistory(before);
        Sound.play(snapped ? 'detent' : 'drop');
        status(`Photo at ${w}%${snapped ? ' · balanced detent' : ''}. Reflow holds at every width.`);
      } else {
        status('Nothing changed.');
      }
    };

    window.addEventListener('pointermove', move, { passive: false, signal });
    window.addEventListener('pointerup', up, { signal });
    window.addEventListener('pointercancel', cancel, { signal });
    window.addEventListener('blur', cancel, { signal });
  });

  grip.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    if (busy || activeDrag) return;
    ev.preventDefault();
    const step = ev.shiftKey ? 6 : 2;
    const dir = ev.key === 'ArrowRight' ? 1 : -1;
    const before = clone(state);
    let w = state.photoWidth + dir * step;
    // Walk across the detent: if the step crosses it, land on it.
    if ((state.photoWidth < PHOTO_DETENT && w >= PHOTO_DETENT) || (state.photoWidth > PHOTO_DETENT && w <= PHOTO_DETENT)) w = PHOTO_DETENT;
    w = widthClamp(w);
    if (w === state.photoWidth) { status(dir > 0 ? 'Widest the photo goes. The column stays readable.' : 'Narrowest the photo goes. The column stays readable.'); Sound.play('knock'); return; }
    state.photoWidth = w;
    applyPhotoWidth({ showBubble: true });
    pushHistory(before);
    const r = grip.getBoundingClientRect();
    const snapped = Math.abs(w - PHOTO_DETENT) < 0.6;
    Sound.play(snapped ? 'detent' : 'paper');
    if (snapped) glint(r.left + r.width / 2, r.top + r.height / 2);
    status(`Photo at ${w}%${snapped ? ' · balanced detent' : ''}. Reflow holds at every width.`);
  });
}

/* ---------- photo drop onto the paragraph ---------- */

function placePhotoAt({ x = 0, y = 0, commit = true, sound = true, message = true } = {}) {
  state.photoPlaced = true;
  state.photoWidth = widthClamp(state.photoWidth);
  applyPhoto({ animate: false });
  applyPhotoWidth();
  growIn(els.visitPhoto, 'photo');
  if (sound) Sound.play('drop');
  petals(x || window.innerWidth / 2, y || 200, { count: 10 });
  const pr = els.visitPhoto.getBoundingClientRect();
  setTimeout(() => glint(pr.right - 24, pr.bottom - 22), 140);
  if (commit) {
    const before = clone(state);
    // The snapshot has to carry the pre-drop value, so undo below rewrites it.
    before.photoPlaced = false;
    pushHistory(before);
    if (message) status('Photo placed beside the words. Every word stays. One undo puts it back.');
  }
}

function wirePhotoDrop() {
  const chip = els.photoChip;
  const visit = els.visit;

  const hit = (x, y) => {
    const r = visit.getBoundingClientRect();
    return x >= r.left - 14 && x <= r.right + 14 && y >= r.top - 14 && y <= r.bottom + 14;
  };

  chip.addEventListener('pointerdown', (ev) => {
    if (busy || activeDrag) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    ev.preventDefault();
    const start = { x: ev.clientX, y: ev.clientY };
    const pid = ev.pointerId;
    let active = false;
    let over = false;
    const ghost = makeGhost('photo');
    const abort = new AbortController();
    const { signal } = abort;

    const cleanup = () => {
      abort.abort();
      ghost.remove();
      visit.classList.remove('dropping');
      document.body.classList.remove('is-dragging');
      activeDrag = null;
    };

    const cancel = () => {
      if (active) { active = false; cleanup(); status('Photo left in the tray. Nothing changed.'); }
      else cleanup();
    };

    const move = (e) => {
      if (e.pointerId !== pid) return;
      if (!active) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
        active = true;
        activeDrag = { cancel };
        document.body.classList.add('is-dragging');
        Sound.play('pickup');
      }
      e.preventDefault();
      placeGhost(ghost, e.clientX, e.clientY, -1.5);
      const can = hit(e.clientX, e.clientY) && !state.photoPlaced;
      if (can !== over) {
        over = can;
        visit.classList.toggle('dropping', over);
      }
    };

    const up = (e) => {
      if (e.pointerId !== pid) return;
      if (!active) { cleanup(); return; }
      active = false;
      const drop = over;
      cleanup();
      if (drop) {
        suppressChipClick = true;
        setTimeout(() => { suppressChipClick = false; }, 80);
        placePhotoAt({ x: e.clientX, y: e.clientY });
      } else if (hit(e.clientX, e.clientY) && state.photoPlaced) {
        status('That photo is already beside the words. Undo or remove it first.');
      } else {
        status('Photo left in the tray. Drag it onto Visit to place it.');
      }
    };

    window.addEventListener('pointermove', move, { passive: false, signal });
    window.addEventListener('pointerup', up, { signal });
    window.addEventListener('pointercancel', cancel, { signal });
    window.addEventListener('blur', cancel, { signal });
  });

  const placeFromChip = (originEl) => {
    if (busy) return;
    if (state.photoPlaced) {
      status('That photo is already beside the words. Undo or remove it first.');
      Sound.play('knock');
      return;
    }
    const before = clone(state);
    const r = originEl.getBoundingClientRect();
    const fx = r.left + r.width / 2;
    const fy = r.top + r.height / 2;
    placePhotoAt({ x: fx, y: fy, commit: false });
    before.photoPlaced = false;
    pushHistory(before);
    status('Photo placed beside the words. Every word stays. One undo puts it back.');
  };

  chip.addEventListener('click', () => {
    if (suppressChipClick) return;
    placeFromChip(chip);
  });

  chip.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      placeFromChip(chip);
    }
  });

  els.photoRemove.addEventListener('click', () => {
    if (busy || !state.photoPlaced) return;
    const before = clone(state);
    const r = els.photoRemove.getBoundingClientRect();
    state.photoPlaced = false;
    applyPhoto();
    pushHistory(before);
    leaf(r.left + r.width / 2, r.top + r.height / 2);
    Sound.play('paper');
    status('Photo moved back to the tray. Undo brings it back.');
    chip.focus();
  });
}

/* ---------- palette, seeds, sections ---------- */

function setSitePalette(accent, { name = null } = {}) {
  if (busy) return null;
  const norm = normalizeHex(accent);
  if (!norm) return null;
  const before = clone(state);
  state.palette = { name, accent: norm };
  const seedKey = name ? Object.keys(SEEDS).find((k) => SEEDS[k].swatch === name) : null;
  if (seedKey) state.seed = seedKey;
  markSeeds();
  const res = applyPaletteState();
  if (!pushHistory(before)) return res;
  Sound.play('detent');
  const sw = els.swatches.querySelector('.swatch.on');
  if (sw) {
    const r = sw.getBoundingClientRect();
    glint(r.left + r.width / 2, r.top + r.height / 2);
  }
  status(`${res.softened ? 'Color softened into the botanical palette' : 'Palette applied'} · contrast ${res.contrast.toFixed(1)}:1 · one accent on screen`);
  return res;
}

function applySeed(name) {
  if (busy) return;
  const seed = SEEDS[name];
  if (!seed) return;
  finishTyping();
  const before = clone(state);
  state.seed = name;
  state.palette = { name: seed.swatch, accent: seed.accent };
  state.title = seed.title;
  state.lead = seed.lead;
  state.ink = INK;
  render({ force: true });
  growIn(els.titleEl, 'card');
  const changed = pushHistory(before);
  if (changed) {
    Sound.play('paper');
    const r = els.site.getBoundingClientRect();
    petals(r.left + r.width / 2, r.top + 84, { count: 8 });
    els.site.classList.remove('bloom-pulse');
    void els.site.offsetWidth;
    els.site.classList.add('bloom-pulse');
  }
  status(`Seed loaded: ${seed.label}. Every feature stays editable.`);
}

function addSection() {
  if (busy) return;
  const kind = Object.keys(EXTRAS).find((k) => !state.order.includes(k));
  if (!kind) {
    Sound.play('knock');
    status('Give and Announcements are both on the page. Drag them anywhere or undo to remove one.');
    return;
  }
  const before = clone(state);
  state.order = [...state.order, kind];
  applyOrder(state.order, { animate: true });
  const blk = els.site.querySelector(`:scope > .blk[data-id="${kind}"]`);
  growIn(blk, 'section');
  pushHistory(before);
  const r = els.addBtn.getBoundingClientRect();
  petals(r.left + r.width / 2, r.top + r.height / 2, { count: 8 });
  setTimeout(() => glint(r.left + r.width / 2, r.top + r.height / 2), 120);
  Sound.play('drop');
  status(`Section added: ${EXTRAS[kind].title}. One undo removes it.`);
}

function resetSite() {
  if (busy) return;
  cancelActiveDrag();
  finishTyping();
  const before = clone(state);
  state = freshState();
  render({ force: true });
  pushHistory(before);
  Sound.play('paper');
  status('Reset to Quiet. Undo brings your work back.');
}

/* ---------- try to break it ---------- */

async function tryToBreakIt() {
  if (busy) return;
  busy = true;
  finishTyping();
  cancelActiveDrag();
  els.stage.dataset.break = '1';
  els.breakBtn.disabled = true;
  els.resetBtn.disabled = true;
  els.addBtn.disabled = true;
  updateHistoryButtons();

  const before = clone(state);
  const step = async (n, message, fn, pause = 900) => {
    els.stage.dataset.break = String(n);
    fn();
    status(`${n} of 5 · ${message}`, { repair: true });
    await sleep(pause);
  };

  try {
    await step(1, `A ${LONG_TITLE.length}-character title wraps and auto-fits. Nothing clips.`, () => {
      state.title = LONG_TITLE;
      els.titleEl.textContent = state.title;
      applyTitle();
      Sound.play('paper');
    });

    await step(2, 'White text on cream is repaired to umber. The solver picks the ink.', () => {
      state.ink = '#ffffff';
      const ink = applyInkState();
      const ratio = contrast(ink, PAPER);
      els.stage.dataset.contrast = ratio.toFixed(1);
      Sound.play('knock');
    });

    await step(3, 'Neon #39ff14 is softened into a botanical accent.', () => {
      state.palette = { name: null, accent: '#39ff14' };
      const res = applyPaletteState();
      els.stage.dataset.contrast = res.contrast.toFixed(1);
      Sound.play('detent');
      const sw = els.swatches.querySelector('.swatch.on') || els.swatches;
      const r = sw.getBoundingClientRect();
      glint(r.left + r.width / 2, r.top + r.height / 2);
    });

    await step(4, 'A photo lands beside the paragraph. Every word stays.', () => {
      const r = els.visit.getBoundingClientRect();
      if (!state.photoPlaced) {
        placePhotoAt({ x: r.left + r.width * 0.72, y: r.top + r.height * 0.5, commit: false, sound: false });
      } else {
        growIn(els.visitPhoto, 'photo');
      }
      Sound.play('drop');
    });

    await step(5, 'The photo stops at its minimum width. The layout holds.', () => {
      state.photoWidth = 18;
      applyPhotoWidth({ showBubble: true });
      Sound.play('detent');
    }, 950);

    pushHistory(before);
    status('Every attempt repaired. One undo puts it all back.', { repair: true });
    Sound.play('publish');
    const fr = els.frame.getBoundingClientRect();
    petals(fr.left + fr.width / 2, fr.top + 90, { count: 12, burst: 74 });
  } finally {
    delete els.stage.dataset.break;
    busy = false;
    els.breakBtn.disabled = false;
    els.resetBtn.disabled = false;
    els.addBtn.disabled = false;
    updateHistoryButtons();
  }
}

/* ---------- wiring ---------- */

function wireControls() {
  els.undo.addEventListener('click', undo);
  els.redo.addEventListener('click', redo);
  els.resetBtn.addEventListener('click', resetSite);
  els.addBtn.addEventListener('click', addSection);
  els.breakBtn.addEventListener('click', tryToBreakIt);

  els.swatches.addEventListener('click', (ev) => {
    const b = ev.target.closest('.swatch');
    if (!b) return;
    setSitePalette(b.dataset.accent, { name: b.dataset.name });
  });

  els.brandInput.addEventListener('input', () => {
    if (busy) return;
    if (!brandBefore) brandBefore = clone(state);
    const res = resolvePalette(els.brandInput.value, PAPER);
    applyPalette(els.site, res);
    markSwatch(els.brandInput.value);
  });
  els.brandInput.addEventListener('change', () => {
    if (busy) return;
    const before = brandBefore || clone(state);
    brandBefore = null;
    finishTyping();
    const norm = normalizeHex(els.brandInput.value) || BOTANICAL.moss;
    state.palette = { name: null, accent: norm };
    const res = applyPaletteState();
    pushHistory(before);
    Sound.play('detent');
    status(`${res.softened ? 'Brand color softened into the botanical palette' : 'Brand color applied'} · contrast ${res.contrast.toFixed(1)}:1`);
  });

  els.seeds.addEventListener('click', (ev) => {
    const b = ev.target.closest('.seed');
    if (!b) return;
    applySeed(b.dataset.seed);
  });

  els.deviceSeg.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-device]');
    if (!b) return;
    const device = b.dataset.device;
    els.frame.dataset.device = device;
    for (const btn of els.deviceSeg.querySelectorAll('button')) {
      const on = btn.dataset.device === device;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    Sound.play('paper');
    if (device === 'phone') status('Phone preview. The same model stacks into one column in reading order.');
    else status('Desktop preview.');
  });

  window.addEventListener('keydown', (ev) => {
    const mod = ev.metaKey || ev.ctrlKey;
    if (!mod) return;
    const key = ev.key.toLowerCase();
    if (key === 'z') {
      if (activeDrag) {
        ev.preventDefault();
        cancelActiveDrag();
        return;
      }
      if (ev.target && ev.target.isContentEditable) return; // native text undo inside a field
      ev.preventDefault();
      if (ev.shiftKey) redo(); else undo();
    } else if (key === 'y') {
      if (activeDrag) { ev.preventDefault(); cancelActiveDrag(); return; }
      if (ev.target && ev.target.isContentEditable) return;
      ev.preventDefault();
      redo();
    }
  });
}

export function initSiteEditor() {
  els = {
    stage: document.getElementById('play-stage'),
    frame: document.getElementById('editor-frame'),
    site: document.getElementById('site'),
    heroGrid: document.getElementById('hero-grid'),
    titleEl: document.querySelector('[data-field="title"]'),
    leadEl: document.querySelector('[data-field="lead"]'),
    heroPhoto: document.getElementById('hero-photo'),
    photoGrip: document.getElementById('photo-grip'),
    bubble: document.getElementById('photo-bubble'),
    visit: document.querySelector('.blk-visit'),
    visitPhoto: document.getElementById('visit-photo'),
    photoRemove: document.getElementById('photo-remove'),
    photoChip: document.getElementById('photo-chip'),
    photoChipNote: document.getElementById('photo-chip-note'),
    trayNote: document.getElementById('tray-note'),
    swatches: document.getElementById('site-swatches'),
    brandInput: document.getElementById('site-brand'),
    seeds: document.getElementById('site-seeds'),
    addBtn: document.getElementById('add-section'),
    breakBtn: document.getElementById('break-it'),
    resetBtn: document.getElementById('reset'),
    undo: document.getElementById('undo'),
    redo: document.getElementById('redo'),
    deviceSeg: document.getElementById('device-seg'),
  };
  if (!els.site) return null;

  state = load();
  past = [];
  future = [];

  for (const blk of els.site.querySelectorAll(':scope > .blk')) wireBlock(blk);
  wireTextEditing();
  wirePhotoResize();
  wirePhotoDrop();
  wireControls();

  render({ force: true });
  updateHistoryButtons();

  return {
    undo: () => undo(),
    getState: () => clone(state),
    isBusy: () => busy,
  };
}
