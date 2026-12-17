#!/usr/bin/env node
// Records a locked-frame, zero-scroll, 30 fps live walkthrough across all three
// Bloom studios (Open Spread -> Morphing Website -> Multi-Format Poster) with a
// subtle visible pointer cursor, then encodes bloom-demo.mp4, bloom-demo.gif,
// and demo-poster.webp.

import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require(process.env.PLAYWRIGHT_PATH || 'playwright'); }
const { chromium } = playwright;

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DOCS = join(ROOT, 'docs');
const MEDIA = join(DOCS, 'media');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function serve() {
  return new Promise((res) => {
    const srv = createServer(async (req, out) => {
      try {
        const u = new URL(req.url, 'http://127.0.0.1');
        let rel = decodeURIComponent(u.pathname);
        if (rel.endsWith('/')) rel += 'index.html';
        const file = resolve(join(DOCS, rel));
        if (!file.startsWith(DOCS) || !existsSync(file)) { out.writeHead(404); out.end('Not found'); return; }
        const body = await readFile(file);
        out.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
        out.end(body);
      } catch (e) { out.writeHead(500); out.end(String(e)); }
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);

const cursor = { x: 640, y: 420 };

async function moveCursor(page, to, { steps = 16, stepMs = 16 } = {}) {
  const from = { ...cursor };
  for (let i = 1; i <= steps; i++) {
    const k = easeInOut(i / steps);
    const x = from.x + (to.x - from.x) * k;
    const y = from.y + (to.y - from.y) * k;
    await page.mouse.move(x, y);
    cursor.x = x;
    cursor.y = y;
    await sleep(stepMs);
  }
}

async function clickEl(page, selector, { steps = 14, pauseAfter = 450 } = {}) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Missing element for click: ${selector}`);
  const target = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await moveCursor(page, target, { steps, stepMs: 14 });
  await page.mouse.down();
  await sleep(55);
  await page.mouse.up();
  if (pauseAfter) await sleep(pauseAfter);
}

async function dragSmooth(page, from, to, { steps = 26, stepMs = 18, holdMs = 140 } = {}) {
  await moveCursor(page, from, { steps: 14, stepMs: 14 });
  await page.mouse.down();
  await sleep(70);
  for (let i = 1; i <= steps; i++) {
    const k = easeInOut(i / steps);
    const x = from.x + (to.x - from.x) * k;
    const y = from.y + (to.y - from.y) * k;
    await page.mouse.move(x, y);
    cursor.x = x;
    cursor.y = y;
    await sleep(stepMs);
  }
  if (holdMs) await sleep(holdMs);
  await page.mouse.up();
}

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/?fresh=1`;
const rawDir = join(tmpdir(), `bloom-rec-${Date.now()}`);
await mkdir(rawDir, { recursive: true });
await mkdir(MEDIA, { recursive: true });

const WIDTH = 1280;
const HEIGHT = 860;

const browser = await chromium.launch({ headless: true });
let videoPath = null;

try {
  const ctx = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
    recordVideo: { dir: rawDir, size: { width: WIDTH, height: HEIGHT } },
  });
  const page = await ctx.newPage();
  await page.route('**/media/bloom-demo.*', (route) => route.abort());
  await page.goto(base, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  // Lock the camera strictly onto the workbench so Playwright NEVER scrolls or tears the frame.
  await page.addStyleTag({
    content: `
      html, body {
        overflow: hidden !important;
        scroll-behavior: auto !important;
        height: ${HEIGHT}px !important;
        width: ${WIDTH}px !important;
        background: radial-gradient(70% 55% at 20% 10%, #fbf7ee 0%, #f1e9dc 100%) !important;
      }
      .site-header, .hero, .proof-sec, .rules-sec, .arch-sec, .install-sec, .site-footer, .sec-head {
        display: none !important;
      }
      .workbench-sec {
        padding: 22px 0 !important;
        height: ${HEIGHT}px !important;
        display: flex !important;
        align-items: center !important;
      }
      .workbench-sec > .wrap {
        width: ${WIDTH - 56}px !important;
        max-width: none !important;
      }
      .workbench {
        height: ${HEIGHT - 44}px !important;
        display: flex !important;
        flex-direction: column !important;
      }
      .studio-panel:not([hidden]) {
        flex: 1 1 auto !important;
        display: flex !important;
        flex-direction: column !important;
        min-height: 0 !important;
      }
      .spread-stage, .poster-mat {
        flex: 1 1 auto !important;
        height: auto !important;
        min-height: 0 !important;
      }
      .site-mat {
        flex: 1 1 auto !important;
        min-height: 0 !important;
        padding: 16px 24px !important;
        display: flex !important;
        align-items: flex-start !important;
        justify-content: center !important;
        overflow: hidden !important;
      }
      .site-frame {
        max-height: 100% !important;
        overflow: hidden !important;
      }
      .ws-nav { padding: 10px 26px !important; }
      .ws-inner { padding: 15px 26px !important; }
      .ws-hero-photo img { max-height: 210px !important; }
      .ws-h1 { font-size: 30px !important; margin-bottom: 8px !important; }
      .ws-h2 { font-size: 21px !important; margin-bottom: 6px !important; }
      .ws-lead, .ws-body { font-size: 13.5px !important; margin-bottom: 12px !important; line-height: 1.44 !important; }
      .ws-btn { min-height: 32px !important; padding: 0 14px !important; font-size: 12.5px !important; }
      .ws-program-grid { margin-top: 8px !important; gap: 14px !important; }
      .ws-prog-item { padding-top: 8px !important; }
      .ws-prog-item h4 { font-size: 16px !important; }
      .ws-visit-photo img { max-height: 150px !important; }
      .ws-foot { padding: 9px 26px !important; }
      .toast { bottom: 72px !important; }
      #rec-cursor {
        position: fixed; left: 0; top: 0; z-index: 9999; pointer-events: none;
        width: 18px; height: 18px; margin: -9px 0 0 -9px;
        border-radius: 50%;
        background: rgba(36, 30, 24, 0.22);
        border: 2px solid #fdfaf3;
        box-shadow: 0 2px 8px rgba(24, 18, 12, 0.35), 0 0 0 1px rgba(36, 30, 24, 0.35);
        transform: translate3d(-100px, -100px, 0);
        transition: width 90ms ease, height 90ms ease, margin 90ms ease, background-color 90ms ease;
      }
      #rec-cursor.down {
        width: 14px; height: 14px; margin: -7px 0 0 -7px;
        background: rgba(179, 133, 58, 0.72);
      }
    `,
  });

  // Inject smooth visible cursor indicator synced to real mouse events
  await page.evaluate(() => {
    const dot = document.createElement('div');
    dot.id = 'rec-cursor';
    document.body.appendChild(dot);
    window.addEventListener('pointermove', (e) => {
      dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    }, { capture: true, passive: true });
    window.addEventListener('pointerdown', () => dot.classList.add('down'), { capture: true });
    window.addEventListener('pointerup', () => dot.classList.remove('down'), { capture: true });
  });

  // Force spread canvas resize to fit the locked stage cleanly
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await sleep(450);

  // ==================== SCENE 1: OPEN SPREAD ====================
  const pts = await page.evaluate(() => {
    const c = document.getElementById('spread-canvas').getBoundingClientRect();
    const g = window.__bloom.studios.spread.getGeometry();
    return {
      plateStart: { x: c.left + g.plateRect.x + g.plateRect.w * 0.5, y: c.top + g.plateRect.y + g.plateRect.h * 0.42 },
      rectoMid: { x: c.left + g.rectoLive.x + g.rectoLive.w * 0.30, y: c.top + g.rectoLive.y + g.rectoLive.h * 0.46 },
      versoMid: { x: c.left + g.versoLive.x + g.versoLive.w * 0.54, y: c.top + g.versoLive.y + g.versoLive.h * 0.56 },
      seam0: { x: c.left + g.seamX, y: c.top + g.rectoLive.y + g.rectoLive.h * 0.52 },
      seam1: { x: c.left + g.rectoLive.x + g.rectoLive.w * 0.35, y: c.top + g.rectoLive.y + g.rectoLive.h * 0.52 },
      deskCorner: { x: c.left + 36, y: c.top + 36 },
    };
  });

  // Drag limestone plate across right column -> words spring-wrap live
  await dragSmooth(page, pts.plateStart, pts.rectoMid, { steps: 26, stepMs: 18 });
  await sleep(450);

  // Drag plate across the book gutter onto the left page!
  await dragSmooth(page, pts.rectoMid, pts.versoMid, { steps: 30, stepMs: 18 });
  await sleep(480);

  // Dismiss plate toolbar cleanly, then slide the recto column seam
  await moveCursor(page, pts.deskCorner, { steps: 10, stepMs: 12 });
  await page.mouse.click(pts.deskCorner.x, pts.deskCorner.y);
  await sleep(160);
  await dragSmooth(page, pts.seam0, pts.seam1, { steps: 22, stepMs: 18 });
  await sleep(420);

  // Switch paper mood to Evening Slate, pause, then Undo back
  await clickEl(page, '[data-mood="slate"]', { pauseAfter: 750 });
  await clickEl(page, '#wb-undo', { pauseAfter: 500 });

  // ==================== SCENE 2: MORPHING WEBSITE ====================
  await clickEl(page, '#tab-website', { pauseAfter: 650 });

  // Layout morph: Editorial -> Gallery -> Editorial (inner landmarks FLIP-glide!)
  await clickEl(page, '[data-layout="gallery"]', { pauseAfter: 750 });
  await clickEl(page, '[data-layout="editorial"]', { pauseAfter: 620 });

  // Open photo drawer and drag Morning table onto the Visit section (now fully in frame!)
  await clickEl(page, '#site-photos-btn', { pauseAfter: 240 });
  const tileBox = await page.locator('#site-photo-tray [data-photo="table"]').boundingBox();
  const visitBox = await page.locator('[data-id="visit"]').boundingBox();
  if (tileBox && visitBox) {
    await dragSmooth(
      page,
      { x: tileBox.x + tileBox.width / 2, y: tileBox.y + tileBox.height / 2 },
      { x: visitBox.x + visitBox.width * 0.72, y: visitBox.y + Math.min(60, visitBox.height * 0.45) },
      { steps: 24, stepMs: 18, holdMs: 140 },
    );
  }
  await clickEl(page, '#site-photos-btn', { steps: 10, pauseAfter: 380 });

  // Try to break it (5 abuses auto-repaired live!), then one-step Undo!
  await clickEl(page, '#site-break', { pauseAfter: 1000 });
  await clickEl(page, '#wb-undo', { pauseAfter: 620 });

  // Smooth Desktop <-> Phone frame morph, then Publish luminous sweep
  await clickEl(page, '[data-device="phone"]', { pauseAfter: 820 });
  await clickEl(page, '[data-device="desktop"]', { pauseAfter: 620 });
  await clickEl(page, '#site-publish', { pauseAfter: 900 });

  // ==================== SCENE 3: MULTI-FORMAT POSTER ====================
  await clickEl(page, '#tab-poster', { pauseAfter: 620 });

  // Drag headline card upward until magnetic snap guide lights up
  const cardBox = await page.locator('#poster-card').boundingBox();
  if (cardBox) {
    const start = { x: cardBox.x + cardBox.width / 2, y: cardBox.y + 22 };
    const end = { x: cardBox.x + cardBox.width / 2, y: cardBox.y - 125 };
    await dragSmooth(page, start, end, { steps: 24, stepMs: 18, holdMs: 160 });
  }
  await sleep(420);

  // Use anchored floating micro-toolbar to center-align, then deselect for pure poster morphing
  await clickEl(page, '#poster-toolbar [data-align="center"]', { pauseAfter: 420 });
  const matBox = await page.locator('#poster-mat').boundingBox();
  if (matBox) {
    await moveCursor(page, { x: matBox.x + 48, y: matBox.y + 48 }, { steps: 10, stepMs: 12 });
    await page.mouse.click(matBox.x + 48, matBox.y + 48);
    await sleep(220);
  }
  await clickEl(page, '[data-ratio="portrait"]', { pauseAfter: 650 });
  await clickEl(page, '[data-ratio="story"]', { pauseAfter: 720 });
  await clickEl(page, '[data-ratio="slide"]', { pauseAfter: 720 });
  await clickEl(page, '[data-ratio="square"]', { pauseAfter: 750 });

  const vid = page.video();
  await ctx.close();
  videoPath = await vid.path();
} finally {
  await browser.close();
  server.close();
}

const mp4 = join(MEDIA, 'bloom-demo.mp4');
const gif = join(MEDIA, 'bloom-demo.gif');
const poster = join(MEDIA, 'demo-poster.webp');

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${cmd} failed with status ${r.status}`);
};

// High-craft 30 fps H.264 MP4 (ideal for X/Twitter and GitHub Pages)
run('ffmpeg', [
  '-y', '-ss', '0.5', '-i', videoPath,
  '-r', '30',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4,
]);

// Crisp poster frame showing Open Spread in motion
run('ffmpeg', [
  '-y', '-ss', '1.8', '-i', mp4, '-frames:v', '1',
  '-vf', 'scale=1080:-1', '-quality', '88', poster,
]);

// Clean compact GIF for README
run('ffmpeg', [
  '-y', '-i', mp4,
  '-vf', 'fps=12,scale=840:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3',
  gif,
]);

await rm(rawDir, { recursive: true, force: true });
console.log('Recorded clean locked-frame bloom-demo.mp4, bloom-demo.gif, and demo-poster.webp.');
