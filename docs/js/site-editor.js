// Studio 2: Morphing Website Canvas.
// Pure finished website at rest. Hover reveals quiet hairline framing and direct handles.
// Supports landmark-level FLIP layout morphing, desktop/phone frame morphing,
// 1:1 pointer drag reorder, hero split resize with detent, left/right photo drop,
// inline text editing with binary-search auto-fit, Try to break it, Publish sweep, and undo/redo.

import { resolvePalette, applyPalette, resolveInk, normalizeHex, PALETTES, PAPER, INK } from './palette.js';
import { Sound } from './sound.js';
import { flipMorph, growIn, motes, glint, reduced } from './motion.js';
import { announce, toast, watchDrag } from './ui.js';

const STORAGE_KEY = 'bloom.studio.site.v2';
const PHOTO_MIN = 34;
const PHOTO_MAX = 56;
const PHOTO_DETENT = 45;

const PHOTOS = {
  studio: { src: 'assets/photos/studio.webp', label: 'Studio table' },
  courtyard: { src: 'assets/photos/courtyard.webp', label: 'Courtyard' },
  table: { src: 'assets/photos/table.webp', label: 'Morning table' },
  path: { src: 'assets/photos/path.webp', label: 'Ridge path' },
};

const LAYOUTS = {
  editorial: { label: 'Editorial', title: 'Stoneware and letterpress, made slowly by hand.' },
  monograph: { label: 'Monograph', title: 'Objects shaped by clay, linen, and morning light.' },
  gallery: { label: 'Gallery', title: 'Small editions from our Portland workshop.' },
};

const BASE_TEXT = {
  brand: 'Alder & Loom',
  navMeta: 'Portland, OR',
  overline: 'Open studio, Thursday to Sunday',
  title: LAYOUTS.editorial.title,
  lead: 'We throw tableware in unglazed stoneware and print short-run monographs on cotton rag. Stop in to see the kiln yard or pull a proof.',
  ctaPrimary: 'Book a studio visit',
  programTitle: 'This month in the workshop',
  p0Day: 'Thu 18', p0Title: 'Wheel throwing', p0Meta: '6:00 pm, Clay room',
  p1Day: 'Sat 20', p1Title: 'Open kiln firing', p1Meta: '10:00 am, Courtyard',
  p2Day: 'Sun 28', p2Title: 'Letterpress folio', p2Meta: '1:00 pm, Press table',
  visitTitle: 'Visit the courtyard',
  visitBody: 'No appointment needed on weekends. Coffee is on the bench by ten, and every vessel on the shelf can be held before you take it home.',
  visitCta: 'Get directions',
};

const EXTRA_SEEDS = {
  editions: {
    tag: 'Editions',
    heading: 'Autumn stoneware edition',
    body: 'Forty hand-thrown pouring bowls glazed in wood ash and pale iron. Fired in a single reduction cycle and numbered on the foot.',
    cta: 'View the catalog',
  },
  journal: {
    tag: 'Notes',
    heading: 'On paper weight and ink',
    body: 'Why we print our studio notebooks on 160 gsm mould-made rag and mix our own warm umber ink from linseed oil and earth pigments.',
    cta: 'Read the essay',
  },
  private: {
    tag: 'Commissions',
    heading: 'Tableware for restaurants',
    body: 'We partner with two kitchens each season to design stackable plates, pitchers, and linen menus that wear gracefully over years of service.',
    cta: 'Start a conversation',
  },
};

const EXTRA_KEYS = ['editions', 'journal', 'private'];
const BASE_ORDER = ['hero', 'program', 'visit'];
const RUNAWAY_TITLE = 'Stoneware, hand-pulled cotton rag letterpress monographs, wood-ash tableware, and quiet coastal workshop gatherings every weekend in Portland.';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clone = (v) => JSON.parse(JSON.stringify(v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function defaultState() {
  return {
    layout: 'editorial',
    palette: { name: 'moss', accent: PALETTES.moss },
    order: [...BASE_ORDER],
    text: { ...BASE_TEXT },
    extras: {},
    heroPhoto: 'studio',
    visitPhoto: null,
    visitPhotoSide: 'right',
    photoWidth: PHOTO_DETENT,
    ink: INK,
  };
}

function sanitize(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const order = Array.isArray(raw.order)
    ? [...new Set(raw.order.filter((id) => BASE_ORDER.includes(id) || /^[a-z]+(-\d+)?$/.test(String(id))))]
    : [...BASE_ORDER];
  for (const req of BASE_ORDER) if (!order.includes(req)) order.push(req);

  const text = { ...base.text };
  if (raw.text && typeof raw.text === 'object') {
    for (const k of Object.keys(base.text)) {
      if (typeof raw.text[k] === 'string') text[k] = raw.text[k].slice(0, 320);
    }
  }
  const extras = {};
  if (raw.extras && typeof raw.extras === 'object') {
    for (const id of order) {
      if (BASE_ORDER.includes(id) || !raw.extras[id]) continue;
      const e = raw.extras[id];
      const seed = EXTRA_SEEDS[id.split('-')[0]] || EXTRA_SEEDS.editions;
      extras[id] = {
        tag: seed.tag,
        heading: typeof e.heading === 'string' ? e.heading.slice(0, 180) : seed.heading,
        body: typeof e.body === 'string' ? e.body.slice(0, 480) : seed.body,
        cta: typeof e.cta === 'string' ? e.cta.slice(0, 56) : seed.cta,
      };
    }
  }
  return {
    layout: raw.layout in LAYOUTS ? raw.layout : 'editorial',
    palette: raw.palette && normalizeHex(raw.palette.accent)
      ? { name: raw.palette.name ?? null, accent: normalizeHex(raw.palette.accent) }
      : base.palette,
    order,
    text,
    extras,
    heroPhoto: raw.heroPhoto in PHOTOS ? raw.heroPhoto : 'studio',
    visitPhoto: raw.visitPhoto in PHOTOS ? raw.visitPhoto : null,
    visitPhotoSide: raw.visitPhotoSide === 'left' ? 'left' : 'right',
    photoWidth: clamp(Math.round(Number(raw.photoWidth) || PHOTO_DETENT), PHOTO_MIN, PHOTO_MAX),
    ink: normalizeHex(raw.ink) || INK,
  };
}

export function createSiteStudio({ onHistoryChange } = {}) {
  const frame = document.getElementById('site-frame');
  const site = document.getElementById('site-canvas');
  const dock = document.getElementById('site-dock');
  const photoTray = document.getElementById('site-photo-tray');
  const photoToggle = document.getElementById('site-photos-btn');
  const livePill = document.getElementById('site-live-pill');
  const deviceSeg = document.getElementById('device-seg');
  if (!frame || !site) return null;

  let state = load();
  let past = [];
  let future = [];
  let activeDrag = null;
  let typingTimer = null;
  let typingBefore = null;
  let device = 'desktop';
  let trayOpen = false;
  let publishTimer = null;

  const heroGrid = () => site.querySelector('#site-hero-grid');
  const heroPhotoEl = () => site.querySelector('#site-hero-photo');
  const heroImg = () => site.querySelector('#site-hero-img');
  const heroGrip = () => site.querySelector('#site-photo-grip');
  const heroBubble = () => site.querySelector('#site-photo-bubble');
  const visitEl = () => site.querySelector('[data-id="visit"]');
  const visitPhotoWrap = () => site.querySelector('#site-visit-photo');
  const visitPhotoImg = () => site.querySelector('#site-visit-img');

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
    if (typingBefore) {
      pushHistory(typingBefore);
      typingBefore = null;
    }
    clearTimeout(typingTimer);
  }

  // Exact binary-search font fit for the hero headline
  function fitHeadline() {
    const h = site.querySelector('[data-field="title"]');
    if (!h) return;
    const len = (h.textContent || '').trim().length;
    const isPhone = device === 'phone' || site.clientWidth < 520;
    const maxPx = isPhone ? 32 : (state.layout === 'monograph' ? 46 : 42);
    const minPx = isPhone ? 21 : 24;
    if (len <= 48) {
      h.style.fontSize = '';
      return;
    }
    let lo = minPx, hi = maxPx, best = minPx;
    const maxLines = isPhone ? 5 : 4;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) / 2;
      h.style.fontSize = `${mid.toFixed(1)}px`;
      const lh = parseFloat(getComputedStyle(h).lineHeight) || mid * 1.12;
      const lines = Math.round(h.scrollHeight / lh);
      if (lines <= maxLines && h.scrollWidth <= h.clientWidth + 2) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    h.style.fontSize = `${best.toFixed(1)}px`;
  }

  function renderExtraBlock(id, data) {
    const sec = document.createElement('section');
    sec.className = 'ws-sec ws-extra';
    sec.dataset.id = id;
    sec.dataset.title = data.tag;
    sec.tabIndex = 0;
    sec.setAttribute('aria-label', `${data.tag} section. Drag to reorder or use Arrow Up and Down.`);
    sec.innerHTML = `
      <div class="ws-chrome">
        <button class="ws-handle" type="button" data-drag-sec="${esc(id)}" aria-label="Move ${esc(data.tag)} section">Move</button>
        <button class="ws-handle ws-del" type="button" data-del-sec="${esc(id)}" aria-label="Remove ${esc(data.tag)} section">Remove</button>
      </div>
      <div class="ws-inner ws-extra-grid">
        <div data-morph="extra-copy-${esc(id)}">
          <p class="ws-kicker">${esc(data.tag)}</p>
          <h3 class="ws-h2 editable" contenteditable="true" spellcheck="false" data-extra="heading">${esc(data.heading)}</h3>
          <p class="ws-body editable" contenteditable="true" spellcheck="false" data-extra="body">${esc(data.body)}</p>
        </div>
        <div class="ws-extra-act" data-morph="extra-act-${esc(id)}">
          <span class="ws-btn editable" contenteditable="true" spellcheck="false" data-extra="cta">${esc(data.cta)}</span>
        </div>
      </div>`;
    return sec;
  }

  function applyPaletteAndInk() {
    const pal = resolvePalette(state.palette.accent, PAPER);
    applyPalette(site, pal);
    const inkRes = resolveInk(state.ink, PAPER);
    site.style.setProperty('--site-ink', inkRes.ink);
    if (dock) {
      const norm = normalizeHex(state.palette.accent);
      for (const sw of dock.querySelectorAll('.swatch')) {
        const on = normalizeHex(sw.dataset.accent) === norm;
        sw.classList.toggle('on', on);
        sw.setAttribute('aria-pressed', String(on));
      }
      const inp = dock.querySelector('#site-brand-input');
      if (inp && document.activeElement !== inp) inp.value = norm || PALETTES.moss;
    }
    return { pal, inkRes };
  }

  function applyPhotos({ animate = null } = {}) {
    const hero = PHOTOS[state.heroPhoto] || PHOTOS.studio;
    const hImg = heroImg();
    if (hImg && hImg.getAttribute('src') !== hero.src) {
      hImg.setAttribute('src', hero.src);
      if (animate === 'hero') growIn(heroPhotoEl(), 'photo');
    }

    const vSec = visitEl();
    const vWrap = visitPhotoWrap();
    const vImg = visitPhotoImg();
    const visit = state.visitPhoto ? PHOTOS[state.visitPhoto] : null;
    if (vSec && vWrap && vImg) {
      vSec.classList.toggle('has-photo', Boolean(visit));
      vSec.dataset.photoSide = state.visitPhotoSide;
      vWrap.hidden = !visit;
      if (visit) {
        if (vImg.getAttribute('src') !== visit.src) vImg.setAttribute('src', visit.src);
        if (animate === 'visit') growIn(vWrap, 'photo');
      }
    }
  }

  function applyPhotoWidth(showBubble = false) {
    const g = heroGrid();
    const grip = heroGrip();
    const bubble = heroBubble();
    if (g) g.style.setProperty('--photo-w', `${state.photoWidth}%`);
    if (grip) grip.setAttribute('aria-valuenow', String(state.photoWidth));
    if (bubble) {
      bubble.textContent = state.photoWidth === PHOTO_DETENT ? `${PHOTO_DETENT}% Balanced` : `${state.photoWidth}%`;
      if (showBubble) {
        bubble.classList.add('show');
        clearTimeout(applyPhotoWidth._t);
        applyPhotoWidth._t = setTimeout(() => bubble.classList.remove('show'), 950);
      }
    }
  }

  function applyOrder() {
    const foot = site.querySelector('.ws-foot');
    // Remove stale extra nodes
    for (const el of [...site.querySelectorAll('.ws-extra')]) {
      if (!state.order.includes(el.dataset.id)) el.remove();
    }
    // Insert missing extra nodes and reorder cleanly
    for (const id of state.order) {
      let el = site.querySelector(`.ws-sec[data-id="${id}"]`);
      if (!el && state.extras[id]) {
        el = renderExtraBlock(id, state.extras[id]);
      }
      if (el) {
        if (foot) site.insertBefore(el, foot);
        else site.appendChild(el);
      }
    }
  }

  function applyText(force = false) {
    for (const el of site.querySelectorAll('[data-field]')) {
      const k = el.dataset.field;
      if (k in state.text && (force || document.activeElement !== el)) {
        el.textContent = state.text[k];
      }
    }
    for (const sec of site.querySelectorAll('.ws-extra')) {
      const ex = state.extras[sec.dataset.id];
      if (!ex) continue;
      for (const el of sec.querySelectorAll('[data-extra]')) {
        const k = el.dataset.extra;
        if (k in ex && (force || document.activeElement !== el)) {
          el.textContent = ex[k];
        }
      }
    }
    fitHeadline();
  }

  function syncDock() {
    if (!dock) return;
    for (const btn of dock.querySelectorAll('[data-layout]')) {
      const on = btn.dataset.layout === state.layout;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
    }
  }

  function renderAll({ animate = false, forceText = true } = {}) {
    const apply = () => {
      site.dataset.layout = state.layout;
      applyOrder();
      applyPaletteAndInk();
      applyPhotos();
      applyPhotoWidth(false);
      applyText(forceText);
      syncDock();
    };
    if (animate) flipMorph(site, ':scope > .ws-sec', apply, { landmarkSelector: '[data-morph]', duration: 300 });
    else apply();
  }

  function undo() {
    flushTyping();
    if (activeDrag) { activeDrag.cancel(); return true; }
    if (!past.length) return false;
    future.push(clone(state));
    state = sanitize(past.pop());
    save();
    renderAll({ animate: true, forceText: true });
    notifyHistory();
    Sound.play('paper');
    announce('Undone on website.');
    return true;
  }

  function redo() {
    flushTyping();
    if (!future.length) return false;
    past.push(clone(state));
    state = sanitize(future.pop());
    save();
    renderAll({ animate: true, forceText: true });
    notifyHistory();
    Sound.play('paper');
    announce('Redone on website.');
    return true;
  }

  function reset() {
    flushTyping();
    const prev = clone(state);
    state = defaultState();
    pushHistory(prev);
    renderAll({ animate: true, forceText: true });
    Sound.play('paper');
    toast('Website restored to default.');
  }

  function setDevice(next, { quiet = false } = {}) {
    if (next !== 'desktop' && next !== 'phone') return;
    device = next;
    frame.dataset.device = device;
    if (deviceSeg) {
      deviceSeg.dataset.dev = device;
      for (const b of deviceSeg.querySelectorAll('[data-device]')) {
        const on = b.dataset.device === device;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      }
    }
    setTimeout(fitHeadline, 310);
    if (!quiet) {
      Sound.play('paper');
      announce(`Switched to ${device} width.`);
    }
  }

  if (deviceSeg) {
    deviceSeg.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-device]');
      if (btn) setDevice(btn.dataset.device);
    });
  }

  // Inline text editing with 1.2s history coalescing
  site.addEventListener('input', (ev) => {
    const el = ev.target.closest('.editable');
    if (!el) return;
    if (!typingBefore) typingBefore = clone(state);
    const val = (el.textContent || '').replace(/\s+/g, ' ').slice(0, 320);
    if (el.dataset.field && el.dataset.field in state.text) {
      state.text[el.dataset.field] = val;
      if (el.dataset.field === 'title') fitHeadline();
    } else if (el.dataset.extra) {
      const sec = el.closest('.ws-extra');
      if (sec && state.extras[sec.dataset.id]) state.extras[sec.dataset.id][el.dataset.extra] = val;
    }
    clearTimeout(typingTimer);
    typingTimer = setTimeout(flushTyping, 1200);
    save();
  });

  site.addEventListener('blur', (ev) => {
    if (ev.target.closest('.editable')) flushTyping();
  }, true);

  site.addEventListener('keydown', (ev) => {
    const el = ev.target.closest('.editable');
    if (el) {
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); el.blur(); }
      return;
    }
    // Keyboard section reordering on focused section
    const sec = ev.target.closest('.ws-sec');
    if (!sec) return;
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
      ev.preventDefault();
      const idx = state.order.indexOf(sec.dataset.id);
      const nextIdx = clamp(idx + (ev.key === 'ArrowUp' ? -1 : 1), 0, state.order.length - 1);
      if (nextIdx === idx) return;
      const prev = clone(state);
      const nextOrder = [...state.order];
      const [moved] = nextOrder.splice(idx, 1);
      nextOrder.splice(nextIdx, 0, moved);
      state.order = nextOrder;
      pushHistory(prev);
      flipMorph(site, ':scope > .ws-sec', applyOrder, { landmarkSelector: null, duration: 280 });
      sec.focus({ preventScroll: true });
      Sound.play('plop');
      announce(`Moved ${sec.dataset.title} ${ev.key === 'ArrowUp' ? 'up' : 'down'}.`);
    }
  });

  // Delete optional section button
  site.addEventListener('click', (ev) => {
    const delBtn = ev.target.closest('[data-del-sec]');
    if (!delBtn) return;
    const id = delBtn.dataset.delSec;
    if (BASE_ORDER.includes(id)) return;
    const prev = clone(state);
    state.order = state.order.filter((x) => x !== id);
    delete state.extras[id];
    pushHistory(prev);
    flipMorph(site, ':scope > .ws-sec', applyOrder, { landmarkSelector: null, duration: 260 });
    Sound.play('paper');
    toast('Section removed.', { actionLabel: 'Undo', onAction: undo });
  });

  // Direct section reorder drag (handle OR non-editable section margin)
  function startSectionDrag(ev, sec) {
    const id = sec.dataset.id;
    const startOrder = [...state.order];
    const startSnap = clone(state);
    let badge = null;
    let currentOrder = [...startOrder];

    const cancel = watchDrag(ev, {
      onStart: () => {
        activeDrag = { kind: 'section', cancel };
        sec.classList.add('is-ghost');
        site.dataset.dragging = '1';
        badge = document.createElement('div');
        badge.className = 'drag-chip';
        badge.textContent = sec.dataset.title || 'Section';
        badge.style.transform = `translate3d(${ev.clientX + 14}px, ${ev.clientY - 18}px, 0)`;
        document.body.appendChild(badge);
        Sound.play('lift');
      },
      onMove: (mv) => {
        if (badge) badge.style.transform = `translate3d(${mv.clientX + 14}px, ${mv.clientY - 18}px, 0)`;
        // Compute drop slot from midpoints of non-moving sibling sections
        const others = [...site.querySelectorAll(':scope > .ws-sec')].filter((el) => el.dataset.id !== id);
        let slot = others.length;
        for (let i = 0; i < others.length; i++) {
          const r = others[i].getBoundingClientRect();
          if (mv.clientY < r.top + r.height * 0.5) { slot = i; break; }
        }
        const nextOrder = others.map((el) => el.dataset.id);
        nextOrder.splice(slot, 0, id);
        if (nextOrder.join(',') !== currentOrder.join(',')) {
          currentOrder = nextOrder;
          state.order = nextOrder;
          flipMorph(site, ':scope > .ws-sec', applyOrder, { landmarkSelector: null, duration: 250 });
          Sound.play('tick');
        }
      },
      onFinish: (commit) => {
        activeDrag = null;
        sec.classList.remove('is-ghost');
        delete site.dataset.dragging;
        if (badge) badge.remove();
        if (!commit) {
          state.order = startOrder;
          flipMorph(site, ':scope > .ws-sec', applyOrder, { landmarkSelector: null, duration: 240 });
          return;
        }
        if (state.order.join(',') !== startOrder.join(',')) {
          pushHistory(startSnap);
          Sound.play('plop');
          announce(`Moved ${sec.dataset.title} section.`);
        }
      },
    });
  }

  // Hero photo width resize drag
  function startPhotoResize(ev) {
    const grid = heroGrid();
    if (!grid) return;
    const startSnap = clone(state);
    const startX = ev.clientX;
    const startW = state.photoWidth;
    let wasDetent = startW === PHOTO_DETENT;

    const cancel = watchDrag(ev, {
      onStart: () => {
        activeDrag = { kind: 'photoWidth', cancel };
        grid.dataset.resizing = '1';
        Sound.play('lift');
      },
      onMove: (mv) => {
        const gw = Math.max(260, grid.clientWidth);
        const dx = startX - mv.clientX; // dragging left handle widens photo
        let next = clamp(Math.round(startW + (dx / gw) * 100), PHOTO_MIN, PHOTO_MAX);
        const atDetent = Math.abs(next - PHOTO_DETENT) <= 2;
        if (atDetent) next = PHOTO_DETENT;
        if (atDetent && !wasDetent) {
          Sound.play('tick');
          const r = heroGrip().getBoundingClientRect();
          glint(r.left + r.width / 2, r.top + r.height / 2);
        }
        wasDetent = atDetent;
        state.photoWidth = next;
        applyPhotoWidth(true);
        fitHeadline();
      },
      onFinish: (commit) => {
        activeDrag = null;
        delete grid.dataset.resizing;
        if (!commit) {
          state.photoWidth = startW;
          applyPhotoWidth(false);
          fitHeadline();
          return;
        }
        pushHistory(startSnap);
        Sound.play('plop');
      },
    });
  }

  site.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ev.target.closest('#site-photo-grip')) {
      ev.preventDefault();
      startPhotoResize(ev);
      return;
    }
    if (ev.target.closest('.editable') || ev.target.closest('[data-del-sec]')) return;
    const handle = ev.target.closest('[data-drag-sec]');
    const sec = ev.target.closest('.ws-sec');
    if (handle && sec) {
      ev.preventDefault();
      startSectionDrag(ev, sec);
    }
  });

  // Photo tray drag-and-drop onto Hero or Visit (left/right side sensing!)
  function toggleTray(force) {
    trayOpen = force !== undefined ? Boolean(force) : !trayOpen;
    if (photoTray) photoTray.hidden = !trayOpen;
    if (photoToggle) photoToggle.setAttribute('aria-expanded', String(trayOpen));
    if (trayOpen) {
      growIn(photoTray, 'card');
      Sound.play('pick');
    }
  }

  if (photoToggle) {
    photoToggle.addEventListener('click', () => toggleTray());
  }

  if (photoTray) {
    let suppressClick = false;
    photoTray.addEventListener('pointerdown', (ev) => {
      const tile = ev.target.closest('[data-photo]');
      if (!tile || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
      const photoKey = tile.dataset.photo;
      const info = PHOTOS[photoKey];
      if (!info) return;

      let ghost = null;
      let dropZone = null; // { target: 'hero'|'visit', side: 'left'|'right' }

      const clearZones = () => {
        for (const el of site.querySelectorAll('.drop-target')) {
          el.classList.remove('drop-target', 'drop-left', 'drop-right');
        }
      };

      const cancel = watchDrag(ev, {
        onStart: () => {
          activeDrag = { kind: 'photoDrop', cancel };
          suppressClick = true;
          ghost = document.createElement('div');
          ghost.className = 'drag-photo-ghost';
          ghost.innerHTML = `<img src="${info.src}" alt=""><span>${esc(info.label)}</span>`;
          ghost.style.transform = `translate3d(${ev.clientX + 14}px, ${ev.clientY - 22}px, 0)`;
          document.body.appendChild(ghost);
          Sound.play('lift');
        },
        onMove: (mv) => {
          if (ghost) ghost.style.transform = `translate3d(${mv.clientX + 14}px, ${mv.clientY - 22}px, 0)`;
          clearZones();
          dropZone = null;
          const vEl = visitEl();
          const hEl = heroPhotoEl();
          if (vEl) {
            const vr = vEl.getBoundingClientRect();
            if (mv.clientX >= vr.left && mv.clientX <= vr.right && mv.clientY >= vr.top && mv.clientY <= vr.bottom) {
              const side = mv.clientX < vr.left + vr.width / 2 ? 'left' : 'right';
              vEl.classList.add('drop-target', side === 'left' ? 'drop-left' : 'drop-right');
              dropZone = { target: 'visit', side };
              return;
            }
          }
          if (hEl) {
            const hr = hEl.getBoundingClientRect();
            if (mv.clientX >= hr.left && mv.clientX <= hr.right && mv.clientY >= hr.top && mv.clientY <= hr.bottom) {
              hEl.classList.add('drop-target');
              dropZone = { target: 'hero', side: 'right' };
            }
          }
        },
        onFinish: (commit) => {
          activeDrag = null;
          clearZones();
          if (ghost) ghost.remove();
          setTimeout(() => { suppressClick = false; }, 60);
          if (!commit || !dropZone) return;
          const prev = clone(state);
          if (dropZone.target === 'visit') {
            state.visitPhoto = photoKey;
            state.visitPhotoSide = dropZone.side;
            pushHistory(prev);
            flipMorph(site, ':scope > .ws-sec', () => applyPhotos({ animate: 'visit' }), { landmarkSelector: '[data-morph]', duration: 280 });
            const r = visitPhotoWrap().getBoundingClientRect();
            motes(r.left + r.width / 2, r.top + r.height / 2, { count: 7, burst: 42 });
            Sound.play('plop');
            toast(`Placed ${info.label} on ${dropZone.side}. Words kept intact.`, { actionLabel: 'Undo', onAction: undo });
          } else {
            state.heroPhoto = photoKey;
            pushHistory(prev);
            applyPhotos({ animate: 'hero' });
            const r = heroPhotoEl().getBoundingClientRect();
            motes(r.left + r.width / 2, r.top + r.height / 2, { count: 7, burst: 42 });
            Sound.play('plop');
          }
        },
      });
    });

    // Keyboard / tap path for photo tray tiles
    photoTray.addEventListener('click', (ev) => {
      if (suppressClick) return;
      const tile = ev.target.closest('[data-photo]');
      if (!tile) return;
      const key = tile.dataset.photo;
      const prev = clone(state);
      state.visitPhoto = key;
      state.visitPhotoSide = state.visitPhotoSide === 'left' ? 'right' : 'left';
      pushHistory(prev);
      flipMorph(site, ':scope > .ws-sec', () => applyPhotos({ animate: 'visit' }), { landmarkSelector: '[data-morph]', duration: 280 });
      Sound.play('plop');
      toast(`Placed ${PHOTOS[key].label} beside Visit.`, { actionLabel: 'Undo', onAction: undo });
    });
  }

  // Dock actions: Layout morph, Swatches, Custom brand hex, Add section, Try to break it, Publish
  function addSection() {
    const unused = EXTRA_KEYS.find((k) => !state.order.includes(k));
    const baseKey = unused || EXTRA_KEYS[Object.keys(state.extras).length % EXTRA_KEYS.length];
    const id = unused ? baseKey : `${baseKey}-${Date.now().toString(36).slice(-3)}`;
    const prev = clone(state);
    state.extras[id] = { ...EXTRA_SEEDS[baseKey] };
    state.order = [...state.order, id];
    pushHistory(prev);
    flipMorph(site, ':scope > .ws-sec', applyOrder, { landmarkSelector: null, duration: 280 });
    applyText(true);
    Sound.play('plop');
    announce(`Added ${EXTRA_SEEDS[baseKey].tag} section.`);
  }

  function tryToBreakIt() {
    flushTyping();
    toggleTray(false);
    const prev = clone(state);
    state.text.title = RUNAWAY_TITLE;
    state.ink = '#ffffff'; // solver will repair back to dark legible ink
    state.palette = { name: null, accent: '#ff00d4' }; // solver softens neon magenta + guarantees contrast
    state.photoWidth = 22; // solver clamps to PHOTO_MIN
    state.visitPhoto = 'table';
    state.visitPhotoSide = 'left';
    if (!state.order.includes('editions')) {
      state.extras.editions = { ...EXTRA_SEEDS.editions };
      state.order = [...state.order, 'editions'];
    }
    state = sanitize(state);
    pushHistory(prev);
    renderAll({ animate: true, forceText: true });
    const { pal } = applyPaletteAndInk();
    Sound.play('chime');
    toast(`Repaired 5 abuses: contrast ${pal.contrast.toFixed(1)}:1, ink restored, headline fitted.`, {
      actionLabel: 'Undo',
      onAction: undo,
      duration: 4200,
    });
  }

  function triggerPublish() {
    frame.removeAttribute('data-published');
    void frame.offsetWidth;
    frame.setAttribute('data-published', '1');
    Sound.play('publish');
    if (livePill) {
      livePill.hidden = false;
      growIn(livePill, 'card');
      clearTimeout(publishTimer);
      publishTimer = setTimeout(() => { livePill.hidden = true; }, 3800);
    }
    announce('Published alderandloom.studio.');
  }

  if (dock) {
    dock.addEventListener('click', (ev) => {
      const layBtn = ev.target.closest('[data-layout]');
      if (layBtn) {
        const nextLayout = layBtn.dataset.layout;
        if (nextLayout === state.layout) return;
        const prev = clone(state);
        state.layout = nextLayout;
        if (Object.values(LAYOUTS).some((l) => l.title === state.text.title)) {
          state.text.title = LAYOUTS[nextLayout].title;
        }
        pushHistory(prev);
        renderAll({ animate: true, forceText: true });
        Sound.play('paper');
        announce(`Morphed layout to ${LAYOUTS[nextLayout].label}.`);
        return;
      }
      const sw = ev.target.closest('.swatch[data-accent]');
      if (sw) {
        const prev = clone(state);
        state.palette = { name: sw.dataset.name || null, accent: sw.dataset.accent };
        pushHistory(prev);
        applyPaletteAndInk();
        const r = sw.getBoundingClientRect();
        glint(r.left + r.width / 2, r.top + r.height / 2);
        Sound.play('pick');
        return;
      }
      if (ev.target.closest('#site-add')) { addSection(); return; }
      if (ev.target.closest('#site-break')) { tryToBreakIt(); return; }
      if (ev.target.closest('#site-publish')) { triggerPublish(); return; }
    });

    const brandInput = dock.querySelector('#site-brand-input');
    if (brandInput) {
      let brandBefore = null;
      brandInput.addEventListener('focus', () => { brandBefore = clone(state); });
      brandInput.addEventListener('input', () => {
        const norm = normalizeHex(brandInput.value);
        if (!norm) return;
        state.palette = { name: null, accent: norm };
        applyPaletteAndInk();
      });
      brandInput.addEventListener('change', () => {
        if (brandBefore) { pushHistory(brandBefore); brandBefore = null; }
        Sound.play('tick');
      });
    }
  }

  renderAll({ animate: false, forceText: true });
  setDevice('desktop', { quiet: true });
  notifyHistory();

  return {
    undo,
    redo,
    reset,
    setDevice,
    onShow() {
      fitHeadline();
      notifyHistory();
    },
    onHide() {
      flushTyping();
      toggleTray(false);
    },
    getState: () => clone(state),
    getHistory: () => ({ canUndo: past.length > 0, canRedo: future.length > 0 }),
    triggerBreak: tryToBreakIt,
    triggerPublish,
  };
}
