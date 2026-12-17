// Studio 1: Open Spread, a 60 fps HTML5 Canvas editorial typesetting stage.
// Every single word rides a Hooke's law spring (STIFF = 210, DAMP = 25).
// Drag the floating plate through text, slide the column seam, pull margins,
// resize the plate corner, or undo and watch every word glide back into place.

import { Sound } from './sound.js';
import { reduced, motes, glint } from './motion.js';
import { announce, toast, watchDrag } from './ui.js';

const STORAGE_KEY = 'bloom.studio.spread.v1';
const STIFF = 210;
const DAMP = 25;

const MOODS = {
  daylight: {
    label: 'Daylight Rag',
    deskTop: '#ebe3d5',
    deskBottom: '#dfd4c1',
    paper: '#fdfaf3',
    paperEdge: '#e6dccb',
    gutter: 'rgba(66, 48, 28, 0.14)',
    ink: '#241e18',
    muted: '#736555',
    accent: '#4e6638',
    brass: '#b3853a',
    shadow: 'rgba(64, 45, 24, 0.22)',
  },
  parchment: {
    label: 'Warm Parchment',
    deskTop: '#e6d8c3',
    deskBottom: '#d4c1a5',
    paper: '#f7eedc',
    paperEdge: '#decba9',
    gutter: 'rgba(84, 54, 26, 0.17)',
    ink: '#2e2116',
    muted: '#7b644b',
    accent: '#9c4c33',
    brass: '#b37d2e',
    shadow: 'rgba(78, 50, 22, 0.24)',
  },
  slate: {
    label: 'Evening Slate',
    deskTop: '#1a1918',
    deskBottom: '#11100f',
    paper: '#232220',
    paperEdge: '#35322e',
    gutter: 'rgba(0, 0, 0, 0.42)',
    ink: '#f1ebe0',
    muted: '#a69d8e',
    accent: '#c89e56',
    brass: '#d4a95a',
    shadow: 'rgba(0, 0, 0, 0.48)',
  },
};

const PLATES = {
  courtyard: { src: 'assets/photos/courtyard.webp', label: 'Limestone Courtyard', caption: 'Plate I. Morning light along the west arcade.' },
  studio: { src: 'assets/photos/studio.webp', label: 'Ceramics Table', caption: 'Plate II. Stoneware vessels and cotton rag sheets.' },
  table: { src: 'assets/photos/table.webp', label: 'Morning Table', caption: 'Plate III. Linen, stoneware, and field stems.' },
  path: { src: 'assets/photos/path.webp', label: 'Ridge Path', caption: 'Plate IV. Chalk path above the valley mist.' },
};

const VERSO_PARAS = [
  'Good tools disappear the moment your hand knows where to rest. When a builder moves a stone along a ridge, the wall does not open a preference panel; it answers with arches, mortar, and shadow that belonged there all along.',
  'Software rarely earns that trust because layout math and visual craft are usually kept in separate rooms. Templates protect proportion by locking every door. Blank canvases hand over freedom and leave every alignment hazard to the reader.',
  'Put a pure constraint solver between the pointer and the page, and the bargain changes. You state intent by touching the work itself; the system guards bounds, legibility, and rhythm on every frame.',
];

const RECTO_PARAS = [
  'Drag the limestone plate straight across this column. Each word computes its next measure and rides a critically damped spring into place, never teleporting and never colliding with the frame.',
  'Slide the seam between these columns to widen the commentary track, or pull it past the margin to fold the page into a single calm measure. Pull any outer margin inward to test wide-folio proportions.',
  'Every gesture commits one immutable step. Press undo at any point and watch the entire spread settle gracefully back to where it began.',
];

const STRESS_TITLE = 'A Monograph on Living Proportions, Tactile Solvers, and Direct Manipulation in Modern Editorial Craft';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clone = (v) => JSON.parse(JSON.stringify(v));

function defaultState() {
  return {
    mood: 'daylight',
    title: 'Notes on Quiet Craft',
    subtitle: 'Chapter IV',
    columns: 2,
    seam: 0.54,      // 0.28..0.72 split on recto when columns === 2
    marginX: 0.115,  // 0.065..0.19 fraction of page width
    marginY: 0.11,   // 0.075..0.17 fraction of page height
    typeScale: 1.0,  // 0.88 | 1.0 | 1.12
    plate: {
      photo: 'courtyard',
      page: 'recto', // 'verso' | 'recto'
      x: 0.52,       // normalized inside live text area (0..1)
      y: 0.04,
      w: 0.44,       // width fraction of live text area
      h: 0.46,       // height fraction of live text area
    },
  };
}

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const p = raw.plate && typeof raw.plate === 'object' ? raw.plate : {};
  const w = clamp(Number(p.w) || base.plate.w, 0.24, 0.68);
  const h = clamp(Number(p.h) || base.plate.h, 0.24, 0.64);
  return {
    mood: raw.mood in MOODS ? raw.mood : base.mood,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.slice(0, 140) : base.title,
    subtitle: typeof raw.subtitle === 'string' && raw.subtitle.trim() ? raw.subtitle.slice(0, 48) : base.subtitle,
    columns: raw.columns === 1 ? 1 : 2,
    seam: clamp(Number(raw.seam) || base.seam, 0.28, 0.72),
    marginX: clamp(Number(raw.marginX) || base.marginX, 0.065, 0.19),
    marginY: clamp(Number(raw.marginY) || base.marginY, 0.075, 0.17),
    typeScale: [0.88, 1.0, 1.12].includes(Number(raw.typeScale)) ? Number(raw.typeScale) : 1.0,
    plate: {
      photo: p.photo in PLATES ? p.photo : base.plate.photo,
      page: p.page === 'verso' ? 'verso' : 'recto',
      x: clamp(Number.isFinite(p.x) ? p.x : base.plate.x, 0, Math.max(0, 1 - w)),
      y: clamp(Number.isFinite(p.y) ? p.y : base.plate.y, 0, Math.max(0, 1 - h)),
      w,
      h,
    },
  };
}

// Tokenize paragraphs into stable keyed words so spring identity persists across reflows.
function tokenize(prefix, paragraphs) {
  const tokens = [];
  let idx = 0;
  paragraphs.forEach((p, pIdx) => {
    const words = p.split(/\s+/).filter(Boolean);
    words.forEach((word, wIdx) => {
      tokens.push({ id: `${prefix}-${idx++}`, text: word, paraStart: wIdx === 0 && pIdx > 0 });
    });
  });
  return tokens;
}

const VERSO_WORDS = tokenize('v', VERSO_PARAS);
const RECTO_WORDS = tokenize('r', RECTO_PARAS);

export function createSpreadStudio({ onHistoryChange } = {}) {
  const stageEl = document.getElementById('spread-stage');
  const canvas = document.getElementById('spread-canvas');
  const toolbar = document.getElementById('spread-toolbar');
  const readout = document.getElementById('spread-readout');
  const titleInput = document.getElementById('spread-title-input');
  if (!stageEl || !canvas) return null;

  const ctx = canvas.getContext('2d');
  let state = loadState();
  let past = [];
  let future = [];
  let selected = null; // null | 'plate' | 'title'
  let hover = null;    // null | { kind: 'plate' | 'resize' | 'seam' | 'marginX' | 'marginY' | 'title' }
  let activeDrag = null;
  let guides = [];     // [{ axis: 'x'|'y', pos: number, x1, y1, x2, y2 }]
  let visible = true;

  // Spring maps keyed by token id
  const springs = new Map();
  const plateSpring = { x: 0, y: 0, w: 0, h: 0, tx: 0, ty: 0, tw: 0, th: 0, vx: 0, vy: 0, vw: 0, vh: 0, init: false };
  const images = {};

  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let singlePage = false;
  let geom = null; // computed book & live area rectangles
  let rafId = 0;
  let lastTs = 0;
  let dirtyLayout = true;
  let needsDraw = true;
  let lastDetentKey = null;

  function loadState() {
    try {
      if (new URLSearchParams(location.search).has('fresh')) {
        localStorage.removeItem(STORAGE_KEY);
        return defaultState();
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return sanitizeState(JSON.parse(raw));
    } catch {}
    return defaultState();
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function notifyHistory() {
    onHistoryChange?.({ canUndo: past.length > 0, canRedo: future.length > 0 });
  }

  function pushHistory(prevSnapshot) {
    if (JSON.stringify(prevSnapshot) === JSON.stringify(state)) return;
    past.push(prevSnapshot);
    if (past.length > 60) past.shift();
    future = [];
    saveState();
    notifyHistory();
  }

  function undo() {
    if (activeDrag) {
      activeDrag.cancel();
      return true;
    }
    if (!past.length) return false;
    future.push(clone(state));
    state = sanitizeState(past.pop());
    saveState();
    dirtyLayout = true;
    syncDock();
    schedule();
    notifyHistory();
    Sound.play('paper');
    announce('Undone on spread.');
    return true;
  }

  function redo() {
    if (!future.length) return false;
    past.push(clone(state));
    state = sanitizeState(future.pop());
    saveState();
    dirtyLayout = true;
    syncDock();
    schedule();
    notifyHistory();
    Sound.play('paper');
    announce('Redone on spread.');
    return true;
  }

  function reset() {
    const prev = clone(state);
    state = defaultState();
    selected = null;
    pushHistory(prev);
    dirtyLayout = true;
    syncDock();
    hideToolbar();
    schedule();
    Sound.play('paper');
    toast('Spread restored to default.');
  }

  // Preload photos
  for (const [key, info] of Object.entries(PLATES)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = info.src;
    img.onload = () => { needsDraw = true; schedule(); };
    images[key] = img;
  }

  // Compute physical geometry of the open spread inside cssW x cssH
  function computeGeometry() {
    singlePage = cssW < 660;
    const padX = singlePage ? 16 : clamp(cssW * 0.045, 24, 52);
    const padY = singlePage ? 16 : clamp(cssH * 0.06, 22, 40);
    const maxW = Math.max(240, cssW - padX * 2);
    const maxH = Math.max(280, cssH - padY * 2);

    const aspect = singlePage ? 0.72 : 1.46; // book width / height
    let bw = maxW;
    let bh = bw / aspect;
    if (bh > maxH) {
      bh = maxH;
      bw = bh * aspect;
    }
    const bx = Math.round((cssW - bw) / 2);
    const by = Math.round((cssH - bh) / 2);
    const pw = singlePage ? bw : bw / 2;

    const mx = pw * state.marginX;
    const my = bh * state.marginY;
    const gutterPad = singlePage ? mx : Math.max(mx * 0.92, pw * 0.095);

    const versoPage = { x: bx, y: by, w: pw, h: bh };
    const rectoPage = singlePage ? { x: bx, y: by, w: pw, h: bh } : { x: bx + pw, y: by, w: pw, h: bh };

    const versoLive = {
      x: versoPage.x + mx,
      y: versoPage.y + my,
      w: Math.max(120, versoPage.w - mx - gutterPad),
      h: Math.max(160, versoPage.h - my * 2),
    };
    const rectoLive = {
      x: rectoPage.x + (singlePage ? mx : gutterPad),
      y: rectoPage.y + my,
      w: Math.max(120, rectoPage.w - mx - (singlePage ? mx : gutterPad)),
      h: Math.max(160, rectoPage.h - my * 2),
    };

    const targetPage = singlePage ? 'recto' : state.plate.page;
    const live = targetPage === 'verso' ? versoLive : rectoLive;
    const plateRect = {
      x: live.x + state.plate.x * live.w,
      y: live.y + state.plate.y * live.h,
      w: state.plate.w * live.w,
      h: state.plate.h * live.h,
    };

    const seamGap = Math.max(14, rectoLive.w * 0.055);
    const seamX = rectoLive.x + state.seam * rectoLive.w;

    geom = {
      book: { x: bx, y: by, w: bw, h: bh },
      versoPage,
      rectoPage,
      versoLive,
      rectoLive,
      plateRect,
      platePage: targetPage,
      seamX,
      seamGap,
      titleBox: {
        x: versoLive.x,
        y: versoLive.y + 18,
        w: versoLive.w,
        h: 72,
      },
    };
  }

  // Exact binary-search font fit for the chapter headline
  function fitTitle(text, maxWidth, basePx) {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const wrapAt = (size) => {
      ctx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`;
      const lines = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width <= maxWidth || !cur) cur = test;
        else { lines.push(cur); cur = w; }
      }
      if (cur) lines.push(cur);
      return lines;
    };

    let lo = 16, hi = basePx, bestSize = lo, bestLines = wrapAt(lo);
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      const lines = wrapAt(mid);
      const maxLineW = Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
      if (lines.length <= 3 && maxLineW <= maxWidth + 1) {
        bestSize = mid;
        bestLines = lines;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return { size: Math.round(bestSize * 10) / 10, lines: bestLines };
  }

  // Typeset words into one or more columns while wrapping cleanly around an optional obstacle rect.
  function flowWords(tokens, columns, fontSize, lineH, obstacle) {
    ctx.font = `400 ${fontSize}px "Newsreader", Georgia, serif`;
    const spaceW = ctx.measureText(' ').width;
    const padX = 11;
    const padY = 8;
    const obs = obstacle ? {
      x1: obstacle.x - padX,
      y1: obstacle.y - padY,
      x2: obstacle.x + obstacle.w + padX,
      y2: obstacle.y + obstacle.h + padY,
    } : null;

    const placed = [];
    let colIdx = 0;
    let y = columns[0].y;
    let tIdx = 0;
    let guard = 0;

    while (tIdx < tokens.length && colIdx < columns.length && guard++ < 600) {
      const col = columns[colIdx];
      if (y + lineH > col.y + col.h + 2) {
        colIdx++;
        if (colIdx < columns.length) y = columns[colIdx].y;
        continue;
      }

      // Compute available horizontal spans on this baseline after carving out the plate obstacle
      let spans = [{ x1: col.x, x2: col.x + col.w }];
      if (obs && y + lineH > obs.y1 && y < obs.y2) {
        const nextSpans = [];
        for (const s of spans) {
          if (obs.x2 <= s.x1 || obs.x1 >= s.x2) {
            nextSpans.push(s);
          } else {
            if (obs.x1 - s.x1 >= 44) nextSpans.push({ x1: s.x1, x2: obs.x1 });
            if (s.x2 - obs.x2 >= 44) nextSpans.push({ x1: obs.x2, x2: s.x2 });
          }
        }
        spans = nextSpans;
      }

      if (!spans.length) {
        y += lineH;
        continue;
      }

      for (const span of spans) {
        if (tIdx >= tokens.length) break;
        const spanW = span.x2 - span.x1;
        let lineWords = [];
        let lineW = 0;
        let isParaStart = tokens[tIdx].paraStart;
        const indent = isParaStart ? Math.min(16, fontSize * 1.1) : 0;

        while (tIdx < tokens.length) {
          const tok = tokens[tIdx];
          if (lineWords.length > 0 && tok.paraStart) break;
          const ww = ctx.measureText(tok.text).width;
          const extra = lineWords.length ? spaceW : indent;
          if (lineWords.length > 0 && lineW + extra + ww > spanW) break;
          lineWords.push({ tok, ww });
          lineW += extra + ww;
          tIdx++;
        }

        let x = span.x1 + indent;
        for (const item of lineWords) {
          placed.push({ id: item.tok.id, text: item.tok.text, x, y, fontSize });
          x += item.ww + spaceW;
        }
      }
      y += lineH;
    }

    // Any overflow words fade quietly at the bottom corner instead of clipping off-paper
    while (tIdx < tokens.length) {
      const col = columns[columns.length - 1];
      placed.push({ id: tokens[tIdx].id, text: tokens[tIdx].text, x: col.x, y: col.y + col.h, fontSize, hidden: true });
      tIdx++;
    }
    return placed;
  }

  let layoutCache = { verso: [], recto: [], title: null, fontSize: 13 };

  function recompose(snapImmediately = false) {
    computeGeometry();
    const baseBody = clamp((geom.book.h / 430) * 12.6 * state.typeScale, 10.6, 15.2);
    const lineH = Math.round(baseBody * 1.48 * 10) / 10;

    // Fit title on verso (or top of recto in single-page phone view)
    const titleArea = singlePage ? geom.rectoLive : geom.versoLive;
    const titleFit = fitTitle(state.title, titleArea.w, clamp(geom.book.h * 0.068, 22, 34));
    const titleHeight = titleFit.lines.length * (titleFit.size * 1.12) + 36;
    geom.titleBox = { x: titleArea.x, y: titleArea.y + 12, w: titleArea.w, h: titleHeight };

    // Verso columns (single graceful book column below chapter head)
    let versoPlaced = [];
    if (!singlePage) {
      const vTop = geom.versoLive.y + titleHeight + 24;
      const vCol = [{ x: geom.versoLive.x, y: vTop, w: geom.versoLive.w, h: Math.max(80, geom.versoLive.h - (vTop - geom.versoLive.y) - 16) }];
      const vObs = geom.platePage === 'verso' ? geom.plateRect : null;
      versoPlaced = flowWords(VERSO_WORDS, vCol, baseBody, lineH, vObs);
    }

    // Recto columns (1 or 2 columns with live draggable seam)
    const rTop = singlePage ? geom.rectoLive.y + titleHeight + 10 : geom.rectoLive.y + 18;
    const rH = Math.max(100, geom.rectoLive.h - (rTop - geom.rectoLive.y) - 16);
    const rCols = (!singlePage && state.columns === 2)
      ? [
          { x: geom.rectoLive.x, y: rTop, w: Math.max(70, geom.seamX - geom.seamGap / 2 - geom.rectoLive.x), h: rH },
          { x: geom.seamX + geom.seamGap / 2, y: rTop, w: Math.max(70, (geom.rectoLive.x + geom.rectoLive.w) - (geom.seamX + geom.seamGap / 2)), h: rH },
        ]
      : [{ x: geom.rectoLive.x, y: rTop, w: geom.rectoLive.w, h: rH }];
    const rObs = geom.platePage === 'recto' ? geom.plateRect : null;
    const rectoPlaced = flowWords(singlePage ? [...VERSO_WORDS.slice(0, 36), ...RECTO_WORDS] : RECTO_WORDS, rCols, baseBody, lineH, rObs);

    layoutCache = { verso: versoPlaced, recto: rectoPlaced, title: titleFit, fontSize: baseBody };

    const allPlaced = [...versoPlaced, ...rectoPlaced];
    const activeIds = new Set();
    for (const item of allPlaced) {
      activeIds.add(item.id);
      const ta = item.hidden ? 0 : 1;
      const cur = springs.get(item.id);
      if (!cur || snapImmediately || reduced()) {
        springs.set(item.id, { x: item.x, y: item.y, vx: 0, vy: 0, tx: item.x, ty: item.y, a: ta, ta, text: item.text, fontSize: item.fontSize });
      } else {
        cur.tx = item.x;
        cur.ty = item.y;
        cur.ta = ta;
        cur.text = item.text;
        cur.fontSize = item.fontSize;
      }
    }
    for (const id of springs.keys()) {
      if (!activeIds.has(id)) springs.delete(id);
    }

    // Update plate spring target (1:1 during active plate drag, spring-settled on release/undo/layout change)
    const pr = geom.plateRect;
    const draggingPlate = activeDrag && (activeDrag.kind === 'plate' || activeDrag.kind === 'resize');
    if (!plateSpring.init || draggingPlate || snapImmediately || reduced()) {
      Object.assign(plateSpring, { x: pr.x, y: pr.y, w: pr.w, h: pr.h, tx: pr.x, ty: pr.y, tw: pr.w, th: pr.h, vx: 0, vy: 0, vw: 0, vh: 0, init: true });
    } else {
      plateSpring.tx = pr.x;
      plateSpring.ty = pr.y;
      plateSpring.tw = pr.w;
      plateSpring.th = pr.h;
    }

    dirtyLayout = false;
    needsDraw = true;
    positionToolbar();
  }

  function stepPhysics(dt) {
    const calm = reduced();
    let moving = false;

    for (const s of springs.values()) {
      if (calm) {
        s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0; s.a = s.ta;
        continue;
      }
      const ax = (s.tx - s.x) * STIFF - s.vx * DAMP;
      const ay = (s.ty - s.y) * STIFF - s.vy * DAMP;
      s.vx += ax * dt;
      s.vy += ay * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.a += (s.ta - s.a) * Math.min(1, dt * 14);

      if (Math.abs(s.tx - s.x) > 0.14 || Math.abs(s.ty - s.y) > 0.14 || Math.abs(s.vx) > 0.4 || Math.abs(s.vy) > 0.4 || Math.abs(s.ta - s.a) > 0.01) {
        moving = true;
      } else {
        s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0; s.a = s.ta;
      }
    }

    // Step plate spring
    if (!calm) {
      const p = plateSpring;
      const props = [['x', 'tx', 'vx'], ['y', 'ty', 'vy'], ['w', 'tw', 'vw'], ['h', 'th', 'vh']];
      for (const [k, tk, vk] of props) {
        const a = (p[tk] - p[k]) * 240 - p[vk] * 26;
        p[vk] += a * dt;
        p[k] += p[vk] * dt;
        if (Math.abs(p[tk] - p[k]) > 0.15 || Math.abs(p[vk]) > 0.4) moving = true;
        else { p[k] = p[tk]; p[vk] = 0; }
      }
    } else {
      plateSpring.x = plateSpring.tx; plateSpring.y = plateSpring.ty;
      plateSpring.w = plateSpring.tw; plateSpring.h = plateSpring.th;
    }

    return moving;
  }

  function draw() {
    if (!geom) return;
    const M = MOODS[state.mood] || MOODS.daylight;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Sunlit desk background
    const deskGrad = ctx.createLinearGradient(0, 0, cssW, cssH);
    deskGrad.addColorStop(0, M.deskTop);
    deskGrad.addColorStop(1, M.deskBottom);
    ctx.fillStyle = deskGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Soft top-left directional sunlight falloff across the desk
    const sun = ctx.createRadialGradient(cssW * 0.18, cssH * 0.12, 10, cssW * 0.25, cssH * 0.2, cssW * 0.72);
    sun.addColorStop(0, state.mood === 'slate' ? 'rgba(255, 226, 178, 0.06)' : 'rgba(255, 251, 240, 0.42)');
    sun.addColorStop(1, 'rgba(255, 251, 240, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, cssW, cssH);

    const b = geom.book;
    // Book elevation shadow (warm tinted)
    ctx.save();
    ctx.shadowColor = M.shadow;
    ctx.shadowBlur = 34;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = M.paper;
    roundRect(ctx, b.x, b.y, b.w, b.h, 7);
    ctx.fill();
    ctx.restore();

    // Crisp page edge & top-light specular line
    ctx.strokeStyle = M.paperEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 7);
    ctx.stroke();

    // Realistic book gutter crease in two-page desktop spread
    if (!singlePage) {
      const gx = b.x + b.w / 2;
      const gGrad = ctx.createLinearGradient(gx - 26, 0, gx + 26, 0);
      gGrad.addColorStop(0, 'rgba(0,0,0,0)');
      gGrad.addColorStop(0.46, M.gutter);
      gGrad.addColorStop(0.5, state.mood === 'slate' ? 'rgba(0,0,0,0.58)' : 'rgba(66, 48, 28, 0.24)');
      gGrad.addColorStop(0.54, M.gutter);
      gGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gGrad;
      ctx.fillRect(gx - 26, b.y, 52, b.h);
    }

    // Running header & folio numbers
    ctx.font = `500 9.5px "Instrument Sans", system-ui, sans-serif`;
    ctx.fillStyle = M.muted;
    ctx.textBaseline = 'alphabetic';
    if (!singlePage) {
      ctx.fillText('BLOOM MONOGRAPH', geom.versoLive.x, geom.versoPage.y + geom.versoPage.h * 0.065);
      ctx.textAlign = 'right';
      ctx.fillText(state.subtitle.toUpperCase(), geom.rectoLive.x + geom.rectoLive.w, geom.rectoPage.y + geom.rectoPage.h * 0.065);
      ctx.textAlign = 'left';
      ctx.fillText('14', geom.versoLive.x, geom.versoPage.y + geom.versoPage.h * 0.955);
      ctx.textAlign = 'right';
      ctx.fillText('15', geom.rectoLive.x + geom.rectoLive.w, geom.rectoPage.y + geom.rectoPage.h * 0.955);
      ctx.textAlign = 'left';
    } else {
      ctx.fillText(state.subtitle.toUpperCase(), geom.rectoLive.x, geom.rectoPage.y + geom.rectoPage.h * 0.062);
      ctx.textAlign = 'right';
      ctx.fillText('15', geom.rectoLive.x + geom.rectoLive.w, geom.rectoPage.y + geom.rectoPage.h * 0.96);
      ctx.textAlign = 'left';
    }

    // Quiet margin hairlines ONLY while hovering or dragging margins
    const showMarginGuides = (hover && (hover.kind === 'marginX' || hover.kind === 'marginY')) ||
      (activeDrag && (activeDrag.kind === 'marginX' || activeDrag.kind === 'marginY'));
    if (showMarginGuides) {
      ctx.save();
      ctx.strokeStyle = M.brass;
      ctx.globalAlpha = activeDrag ? 0.65 : 0.35;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      for (const live of singlePage ? [geom.rectoLive] : [geom.versoLive, geom.rectoLive]) {
        ctx.strokeRect(live.x + 0.5, live.y + 0.5, live.w - 1, live.h - 1);
      }
      ctx.restore();
    }

    // Column seam guide on recto (appears subtly on hover/drag; pure paper at rest)
    if (!singlePage && state.columns === 2) {
      const seamHot = (hover && hover.kind === 'seam') || (activeDrag && activeDrag.kind === 'seam');
      if (seamHot) {
        ctx.save();
        ctx.strokeStyle = M.brass;
        ctx.globalAlpha = activeDrag ? 0.85 : 0.45;
        ctx.lineWidth = activeDrag ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(geom.seamX, geom.rectoLive.y + 12);
        ctx.lineTo(geom.seamX, geom.rectoLive.y + geom.rectoLive.h - 10);
        ctx.stroke();

        // Small tactile brass seam pill
        ctx.fillStyle = M.brass;
        roundRect(ctx, geom.seamX - 3, geom.rectoLive.y + geom.rectoLive.h * 0.5 - 16, 6, 32, 3);
        ctx.fill();
        ctx.restore();
      }
    }

    // Chapter heading on verso (or top of recto on phone)
    if (layoutCache.title) {
      const tb = geom.titleBox;
      ctx.save();
      ctx.fillStyle = M.accent;
      ctx.font = `500 10.5px "Instrument Sans", system-ui, sans-serif`;
      ctx.fillText(state.subtitle, tb.x, tb.y + 8);

      ctx.fillStyle = M.ink;
      ctx.font = `600 ${layoutCache.title.size}px "Cormorant Garamond", Georgia, serif`;
      layoutCache.title.lines.forEach((line, i) => {
        ctx.fillText(line, tb.x, tb.y + 24 + (i + 1) * (layoutCache.title.size * 1.06));
      });

      // Quiet hairline highlight when hovering title
      if (hover?.kind === 'title' || selected === 'title') {
        ctx.strokeStyle = M.brass;
        ctx.globalAlpha = selected === 'title' ? 0.85 : 0.4;
        ctx.lineWidth = 1;
        roundRect(ctx, tb.x - 6, tb.y - 4, tb.w + 12, tb.h + 4, 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw every spring-animated word
    ctx.textBaseline = 'top';
    ctx.fillStyle = M.ink;
    ctx.font = `400 ${layoutCache.fontSize}px "Newsreader", Georgia, serif`;
    for (const s of springs.values()) {
      if (s.a < 0.02) continue;
      if (s.a < 0.99) {
        ctx.save();
        ctx.globalAlpha = s.a;
        ctx.fillText(s.text, s.x, s.y);
        ctx.restore();
      } else {
        ctx.fillText(s.text, s.x, s.y);
      }
    }

    // Draw floating editorial plate (photo + quiet caption)
    const p = plateSpring;
    const plateInfo = PLATES[state.plate.photo] || PLATES.courtyard;
    const img = images[state.plate.photo];
    const capH = 20;
    const imgH = Math.max(40, p.h - capH);

    ctx.save();
    if (activeDrag && activeDrag.kind === 'plate') {
      ctx.shadowColor = M.shadow;
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 10;
    } else {
      ctx.shadowColor = M.shadow;
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
    }
    ctx.fillStyle = M.paperEdge;
    roundRect(ctx, p.x, p.y, p.w, imgH, 4);
    ctx.fill();
    ctx.restore();

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      roundRect(ctx, p.x, p.y, p.w, imgH, 4);
      ctx.clip();
      drawCoverImage(ctx, img, p.x, p.y, p.w, imgH);
      ctx.restore();
    }

    // Caption tucked quietly beneath plate
    ctx.save();
    ctx.font = `italic 10px "Newsreader", Georgia, serif`;
    ctx.fillStyle = M.muted;
    ctx.textBaseline = 'top';
    ctx.fillText(truncateText(ctx, plateInfo.caption, p.w), p.x, p.y + imgH + 6);
    ctx.restore();

    // Selection / Hover brass frame + corner resize handle (pure artifact at rest!)
    const plateHot = selected === 'plate' || hover?.kind === 'plate' || hover?.kind === 'resize' ||
      (activeDrag && (activeDrag.kind === 'plate' || activeDrag.kind === 'resize'));
    if (plateHot) {
      ctx.save();
      ctx.strokeStyle = M.brass;
      ctx.lineWidth = selected === 'plate' || activeDrag ? 1.6 : 1;
      ctx.globalAlpha = selected === 'plate' || activeDrag ? 0.95 : 0.55;
      roundRect(ctx, p.x - 2, p.y - 2, p.w + 4, imgH + 4, 5);
      ctx.stroke();

      // Corner resize handle (bottom-right)
      const hx = p.x + p.w;
      const hy = p.y + imgH;
      ctx.globalAlpha = 1;
      ctx.fillStyle = M.paper;
      ctx.strokeStyle = M.brass;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Active magnetic snap guides (only during active drag!)
    if (guides.length) {
      ctx.save();
      ctx.strokeStyle = M.brass;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.8;
      ctx.setLineDash([4, 3]);
      for (const g of guides) {
        ctx.beginPath();
        ctx.moveTo(g.x1, g.y1);
        ctx.lineTo(g.x2, g.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
    needsDraw = false;
  }

  function tick(ts) {
    rafId = 0;
    if (!visible) return;
    if (dirtyLayout) recompose(false);
    const dt = lastTs ? Math.min(0.032, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    const stillMoving = stepPhysics(dt);
    draw();
    if (stillMoving) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastTs = 0;
    }
  }

  function schedule() {
    if (!rafId && visible) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function resizeCanvas() {
    const r = stageEl.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cssW = Math.round(r.width);
    cssH = Math.round(r.height);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    recompose(true);
    draw();
  }

  // Hit-testing in canvas CSS coordinates
  function hitTest(x, y) {
    if (!geom) return null;
    const p = plateSpring;
    const imgH = Math.max(40, p.h - 20);
    // Corner resize handle
    if (Math.hypot(x - (p.x + p.w), y - (p.y + imgH)) <= 15) {
      return { kind: 'resize' };
    }
    // Floating plate body
    if (x >= p.x - 4 && x <= p.x + p.w + 4 && y >= p.y - 4 && y <= p.y + p.h + 4) {
      return { kind: 'plate' };
    }
    // Column seam on recto
    if (!singlePage && state.columns === 2) {
      if (Math.abs(x - geom.seamX) <= 12 && y >= geom.rectoLive.y && y <= geom.rectoLive.y + geom.rectoLive.h) {
        return { kind: 'seam' };
      }
    }
    // Outer page margins (left of verso or right of recto)
    if (!singlePage) {
      if ((Math.abs(x - geom.versoLive.x) <= 10 || Math.abs(x - (geom.rectoLive.x + geom.rectoLive.w)) <= 10) &&
          y >= geom.book.y + 20 && y <= geom.book.y + geom.book.h - 20) {
        return { kind: 'marginX', side: x < geom.book.x + geom.book.w / 2 ? 'left' : 'right' };
      }
      if ((Math.abs(y - geom.versoLive.y) <= 10 || Math.abs(y - (geom.versoLive.y + geom.versoLive.h)) <= 10) &&
          x >= geom.book.x + 20 && x <= geom.book.x + geom.book.w - 20) {
        return { kind: 'marginY', side: y < geom.book.y + geom.book.h / 2 ? 'top' : 'bottom' };
      }
    }
    // Chapter title
    const tb = geom.titleBox;
    if (x >= tb.x - 4 && x <= tb.x + tb.w + 4 && y >= tb.y - 4 && y <= tb.y + tb.h + 4) {
      return { kind: 'title' };
    }
    return null;
  }

  function cursorFor(hit) {
    if (!hit) return 'default';
    if (hit.kind === 'plate') return 'grab';
    if (hit.kind === 'resize') return 'nwse-resize';
    if (hit.kind === 'seam' || hit.kind === 'marginX') return 'ew-resize';
    if (hit.kind === 'marginY') return 'ns-resize';
    if (hit.kind === 'title') return 'text';
    return 'default';
  }

  function showReadout(text, cx, cy) {
    if (!readout) return;
    readout.textContent = text;
    readout.style.left = `${clamp(cx, 64, cssW - 64)}px`;
    readout.style.top = `${clamp(cy - 34, 14, cssH - 40)}px`;
    readout.classList.add('show');
  }

  function hideReadout() {
    if (readout) readout.classList.remove('show');
  }

  function positionToolbar() {
    if (!toolbar) return;
    if (selected !== 'plate' || activeDrag || !geom) {
      toolbar.hidden = true;
      return;
    }
    const p = plateSpring;
    toolbar.hidden = false;
    const tbW = toolbar.offsetWidth || 240;
    const left = clamp(p.x + p.w / 2 - tbW / 2, 12, Math.max(12, cssW - tbW - 12));
    const top = p.y > 56 ? p.y - 46 : Math.min(cssH - 52, p.y + p.h + 8);
    toolbar.style.left = `${Math.round(left)}px`;
    toolbar.style.top = `${Math.round(top)}px`;
    for (const btn of toolbar.querySelectorAll('[data-plate-photo]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.platePhoto === state.plate.photo));
    }
  }

  function hideToolbar() {
    if (toolbar) toolbar.hidden = true;
  }

  function openTitleEditor() {
    if (!titleInput || !geom) return;
    selected = 'title';
    hideToolbar();
    const tb = geom.titleBox;
    titleInput.value = state.title;
    titleInput.style.left = `${Math.round(tb.x - 6)}px`;
    titleInput.style.top = `${Math.round(tb.y + 16)}px`;
    titleInput.style.width = `${Math.round(Math.max(180, tb.w + 12))}px`;
    titleInput.hidden = false;
    titleInput.focus();
    titleInput.select();
    needsDraw = true;
    schedule();
  }

  function commitTitleEditor(save = true) {
    if (!titleInput || titleInput.hidden) return;
    if (save) {
      const next = titleInput.value.trim().slice(0, 140);
      if (next && next !== state.title) {
        const prev = clone(state);
        state.title = next;
        pushHistory(prev);
        dirtyLayout = true;
        Sound.play('pick');
      }
    }
    titleInput.hidden = true;
    selected = null;
    schedule();
  }

  if (titleInput) {
    titleInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); commitTitleEditor(true); }
      if (ev.key === 'Escape') { ev.preventDefault(); commitTitleEditor(false); }
    });
    titleInput.addEventListener('blur', () => commitTitleEditor(true));
  }

  // Pointer interaction on the live canvas
  canvas.addEventListener('pointermove', (ev) => {
    if (activeDrag) return;
    const r = canvas.getBoundingClientRect();
    const hit = hitTest(ev.clientX - r.left, ev.clientY - r.top);
    const changed = JSON.stringify(hit) !== JSON.stringify(hover);
    hover = hit;
    canvas.style.cursor = cursorFor(hit);
    if (changed) { needsDraw = true; schedule(); }
  });

  canvas.addEventListener('pointerleave', () => {
    if (activeDrag) return;
    if (hover) { hover = null; canvas.style.cursor = 'default'; needsDraw = true; schedule(); }
  });

  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    commitTitleEditor(true);
    const r = canvas.getBoundingClientRect();
    const px = ev.clientX - r.left;
    const py = ev.clientY - r.top;
    const hit = hitTest(px, py);

    if (!hit) {
      if (selected) {
        selected = null;
        hideToolbar();
        needsDraw = true;
        schedule();
      }
      return;
    }

    if (hit.kind === 'title') {
      ev.preventDefault();
      openTitleEditor();
      return;
    }

    const startState = clone(state);
    const startRect = { ...plateSpring };
    const grabX = px - startRect.x;
    const grabY = py - startRect.y;
    lastDetentKey = null;

    if (hit.kind === 'plate') {
      selected = 'plate';
      positionToolbar();
      needsDraw = true;
      schedule();
    }

    const cancel = watchDrag(ev, {
      onStart: () => {
        activeDrag = { kind: hit.kind, cancel };
        hideToolbar();
        canvas.style.cursor = hit.kind === 'plate' ? 'grabbing' : cursorFor(hit);
        Sound.play('lift');
      },
      onMove: (mv) => {
        const mr = canvas.getBoundingClientRect();
        const mx = mv.clientX - mr.left;
        const my = mv.clientY - mr.top;
        guides = [];

        if (hit.kind === 'plate') {
          // Determine which page the pointer is over (desktop supports dragging across verso & recto!)
          const midBook = geom.book.x + geom.book.w / 2;
          const targetPage = singlePage ? 'recto' : (mx < midBook ? 'verso' : 'recto');
          const live = targetPage === 'verso' ? geom.versoLive : geom.rectoLive;
          state.plate.page = targetPage;

          let nx = clamp((mx - grabX - live.x) / live.w, 0, Math.max(0, 1 - state.plate.w));
          let ny = clamp((my - grabY - live.y) / live.h, 0, Math.max(0, 1 - state.plate.h));

          // Magnetic snapping to left, center, right of the live column area
          const centerX = (1 - state.plate.w) / 2;
          const snapsX = [
            { val: 0, gx: live.x, key: 'left' },
            { val: centerX, gx: live.x + live.w / 2, key: 'center' },
            { val: 1 - state.plate.w, gx: live.x + live.w, key: 'right' },
          ];
          let snapped = null;
          for (const s of snapsX) {
            if (Math.abs(nx - s.val) < 0.032) {
              nx = s.val;
              snapped = s;
              guides.push({ x1: s.gx, y1: live.y, x2: s.gx, y2: live.y + live.h });
              break;
            }
          }
          if (snapped && lastDetentKey !== snapped.key) {
            lastDetentKey = snapped.key;
            Sound.play('tick');
          } else if (!snapped) {
            lastDetentKey = null;
          }

          state.plate.x = nx;
          state.plate.y = ny;
          dirtyLayout = true;
          showReadout(snapped?.key === 'center' ? 'Centered' : `${Math.round(nx * 100)}%, ${Math.round(ny * 100)}%`, mx, my);
          schedule();
        } else if (hit.kind === 'resize') {
          const live = geom.platePage === 'verso' ? geom.versoLive : geom.rectoLive;
          const newW = clamp((mx - startRect.x) / live.w, 0.24, Math.min(0.68, 1 - state.plate.x));
          const ratio = startState.plate.h / startState.plate.w;
          const newH = clamp(newW * ratio, 0.24, Math.min(0.64, 1 - state.plate.y));
          state.plate.w = newW;
          state.plate.h = newH;
          dirtyLayout = true;
          showReadout(`${Math.round(newW * 100)}% width`, mx, my);
          schedule();
        } else if (hit.kind === 'seam') {
          const frac = (mx - geom.rectoLive.x) / geom.rectoLive.w;
          if (frac > 0.82 || frac < 0.18) {
            showReadout('Release for 1 column', mx, geom.rectoLive.y + 40);
            state.seam = clamp(frac, 0.22, 0.78);
            activeDrag.shut = true;
          } else {
            activeDrag.shut = false;
            let snappedFrac = clamp(frac, 0.28, 0.72);
            if (Math.abs(snappedFrac - 0.5) < 0.024) {
              snappedFrac = 0.5;
              if (lastDetentKey !== 'half') { lastDetentKey = 'half'; Sound.play('tick'); }
              showReadout('50 / 50 Balanced', mx, geom.rectoLive.y + 40);
            } else {
              lastDetentKey = null;
              showReadout(`${Math.round(snappedFrac * 100)} / ${Math.round((1 - snappedFrac) * 100)}`, mx, geom.rectoLive.y + 40);
            }
            state.seam = snappedFrac;
          }
          dirtyLayout = true;
          schedule();
        } else if (hit.kind === 'marginX') {
          const pw = geom.versoPage.w;
          const dist = hit.side === 'left'
            ? (mx - geom.versoPage.x) / pw
            : (geom.rectoPage.x + geom.rectoPage.w - mx) / pw;
          let m = clamp(dist, 0.065, 0.19);
          if (Math.abs(m - 0.115) < 0.008) {
            m = 0.115;
            if (lastDetentKey !== 'golden') { lastDetentKey = 'golden'; Sound.play('tick'); }
            showReadout('Classic margin', mx, my);
          } else {
            lastDetentKey = null;
            showReadout(`Margin ${Math.round(m * 100)}%`, mx, my);
          }
          state.marginX = m;
          dirtyLayout = true;
          schedule();
        } else if (hit.kind === 'marginY') {
          const bh = geom.book.h;
          const dist = hit.side === 'top'
            ? (my - geom.book.y) / bh
            : (geom.book.y + geom.book.h - my) / bh;
          state.marginY = clamp(dist, 0.075, 0.17);
          dirtyLayout = true;
          showReadout(`Top margin ${Math.round(state.marginY * 100)}%`, mx, my);
          schedule();
        }
      },
      onFinish: (commit) => {
        const wasShut = activeDrag?.shut;
        activeDrag = null;
        guides = [];
        hideReadout();
        canvas.style.cursor = cursorFor(hover);

        if (!commit) {
          state = startState;
          dirtyLayout = true;
          positionToolbar();
          schedule();
          return;
        }
        if (hit.kind === 'seam' && wasShut) {
          state.columns = 1;
          state.seam = 0.54;
          syncDock();
          announce('Merged into a single column.');
        }
        pushHistory(startState);
        dirtyLayout = true;
        positionToolbar();
        schedule();
        Sound.play('plop');

        if (hit.kind === 'plate') {
          const cr = canvas.getBoundingClientRect();
          motes(cr.left + plateSpring.x + plateSpring.w / 2, cr.top + plateSpring.y + plateSpring.h / 2, { count: 7, burst: 40 });
        }
      },
    });
  });

  // Keyboard support on the canvas (arrow keys nudge plate, [ / ] adjust margins, C toggles columns)
  canvas.addEventListener('keydown', (ev) => {
    const step = ev.shiftKey ? 0.08 : 0.025;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.key)) {
      ev.preventDefault();
      selected = 'plate';
      const prev = clone(state);
      if (ev.key === 'ArrowLeft') state.plate.x = clamp(state.plate.x - step, 0, 1 - state.plate.w);
      if (ev.key === 'ArrowRight') state.plate.x = clamp(state.plate.x + step, 0, 1 - state.plate.w);
      if (ev.key === 'ArrowUp') state.plate.y = clamp(state.plate.y - step, 0, 1 - state.plate.h);
      if (ev.key === 'ArrowDown') state.plate.y = clamp(state.plate.y + step, 0, 1 - state.plate.h);
      pushHistory(prev);
      dirtyLayout = true;
      schedule();
      Sound.play('tick');
    } else if (ev.key === '[') {
      const prev = clone(state);
      state.marginX = clamp(state.marginX - 0.015, 0.065, 0.19);
      pushHistory(prev);
      dirtyLayout = true;
      schedule();
    } else if (ev.key === ']') {
      const prev = clone(state);
      state.marginX = clamp(state.marginX + 0.015, 0.065, 0.19);
      pushHistory(prev);
      dirtyLayout = true;
      schedule();
    } else if (ev.key.toLowerCase() === 'c' && !ev.metaKey && !ev.ctrlKey) {
      toggleColumns();
    } else if (ev.key === 'Escape') {
      selected = null;
      hideToolbar();
      needsDraw = true;
      schedule();
    }
  });

  // Floating plate micro-toolbar actions
  if (toolbar) {
    toolbar.addEventListener('click', (ev) => {
      const photoBtn = ev.target.closest('[data-plate-photo]');
      if (photoBtn) {
        const key = photoBtn.dataset.platePhoto;
        if (key in PLATES && key !== state.plate.photo) {
          const prev = clone(state);
          state.plate.photo = key;
          pushHistory(prev);
          needsDraw = true;
          positionToolbar();
          schedule();
          Sound.play('pick');
        }
        return;
      }
      const actBtn = ev.target.closest('[data-plate-act]');
      if (actBtn) {
        const act = actBtn.dataset.plateAct;
        const prev = clone(state);
        if (act === 'center') {
          state.plate.x = (1 - state.plate.w) / 2;
          const r = actBtn.getBoundingClientRect();
          glint(r.left + r.width / 2, r.top + r.height / 2);
          Sound.play('tick');
        } else if (act === 'size') {
          state.plate.w = 0.44;
          state.plate.h = 0.46;
          state.plate.x = clamp(state.plate.x, 0, 1 - state.plate.w);
          Sound.play('paper');
        }
        pushHistory(prev);
        dirtyLayout = true;
        schedule();
      }
    });
  }

  // Dock controls
  const dock = document.getElementById('spread-dock');
  function toggleColumns(target) {
    const prev = clone(state);
    state.columns = target ?? (state.columns === 2 ? 1 : 2);
    pushHistory(prev);
    dirtyLayout = true;
    syncDock();
    schedule();
    Sound.play('paper');
  }

  function syncDock() {
    if (!dock) return;
    for (const b of dock.querySelectorAll('[data-mood]')) {
      const on = b.dataset.mood === state.mood;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    for (const b of dock.querySelectorAll('[data-cols]')) {
      const on = Number(b.dataset.cols) === state.columns;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
    for (const b of dock.querySelectorAll('[data-scale]')) {
      const on = Number(b.dataset.scale) === state.typeScale;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    }
  }

  function runStress() {
    const prev = clone(state);
    state.title = STRESS_TITLE;
    state.marginX = 0.165;
    state.columns = 2;
    state.seam = 0.42;
    state.plate.page = 'recto';
    state.plate.x = 0.24;
    state.plate.y = 0.22;
    state.plate.w = 0.52;
    state.plate.h = 0.46;
    pushHistory(prev);
    dirtyLayout = true;
    syncDock();
    schedule();
    Sound.play('chime');
    toast('Refitted runaway title, wide margins, and centered plate.', {
      actionLabel: 'Undo',
      onAction: undo,
    });
  }

  if (dock) {
    dock.addEventListener('click', (ev) => {
      const moodBtn = ev.target.closest('[data-mood]');
      if (moodBtn) {
        const prev = clone(state);
        state.mood = moodBtn.dataset.mood;
        pushHistory(prev);
        syncDock();
        needsDraw = true;
        schedule();
        Sound.play('pick');
        return;
      }
      const colBtn = ev.target.closest('[data-cols]');
      if (colBtn) {
        toggleColumns(Number(colBtn.dataset.cols));
        return;
      }
      const scaleBtn = ev.target.closest('[data-scale]');
      if (scaleBtn) {
        const prev = clone(state);
        state.typeScale = Number(scaleBtn.dataset.scale);
        pushHistory(prev);
        dirtyLayout = true;
        syncDock();
        schedule();
        Sound.play('tick');
        return;
      }
      if (ev.target.closest('#spread-stress')) {
        runStress();
      }
    });
  }

  // ResizeObserver & visibility
  const ro = new ResizeObserver(() => resizeCanvas());
  ro.observe(stageEl);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      dirtyLayout = true;
      schedule();
    });
  }

  syncDock();
  resizeCanvas();
  notifyHistory();

  return {
    undo,
    redo,
    reset,
    onShow() {
      visible = true;
      resizeCanvas();
      notifyHistory();
    },
    onHide() {
      visible = false;
      commitTitleEditor(true);
      hideToolbar();
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    },
    getState: () => clone(state),
    getHistory: () => ({ canUndo: past.length > 0, canRedo: future.length > 0 }),
    getGeometry: () => geom,
    triggerStress: runStress,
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

function drawCoverImage(ctx, img, x, y, w, h) {
  const ir = img.naturalWidth / img.naturalHeight;
  const br = w / h;
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (ir > br) {
    sw = img.naturalHeight * br;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / br;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function truncateText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 4 && ctx.measureText(s + '...').width > maxW) s = s.slice(0, -1);
  return s + '...';
}
