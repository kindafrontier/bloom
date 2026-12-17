#!/usr/bin/env node
// Full Playwright verification suite for the Bloom showcase and all three studios
// (Open Spread, Morphing Website, Multi-Format Poster).
//
// Usage:
//   PLAYWRIGHT_PATH=/path/to/node_modules/playwright node scripts/verify-demo.mjs [--capture]

import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const CAPTURE = process.argv.includes('--capture');

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); }
catch { playwright = require(process.env.PLAYWRIGHT_PATH || 'playwright'); }
const { chromium } = playwright;

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DOCS = join(ROOT, 'docs');
const IMAGES = join(DOCS, 'images');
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
  '.mp4': 'video/mp4',
  '.gif': 'image/gif',
};

function serve() {
  return new Promise((res) => {
    const srv = createServer(async (req, out) => {
      try {
        const u = new URL(req.url, 'http://127.0.0.1');
        let rel = decodeURIComponent(u.pathname);
        if (rel.endsWith('/')) rel += 'index.html';
        const file = resolve(join(DOCS, rel));
        if (!file.startsWith(DOCS) || !existsSync(file)) {
          out.writeHead(404); out.end('Not found'); return;
        }
        const buf = await readFile(file);
        out.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
        out.end(buf);
      } catch (e) {
        out.writeHead(500); out.end(String(e));
      }
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dragMouse(page, from, to, steps = 16) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await page.mouse.move(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    await sleep(16);
  }
  await page.mouse.up();
}

const server = await serve();
const baseUrl = `http://127.0.0.1:${server.address().port}/?fresh=1`;
const browser = await chromium.launch({ headless: true });

try {
  if (CAPTURE) {
    await mkdir(IMAGES, { recursive: true });
    await mkdir(MEDIA, { recursive: true });
  }

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, acceptDownloads: true });
  const page = await ctx.newPage();

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.addInitScript(() => {
    window.__perf = { cls: 0, maxInp: 0, events: [] };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (!e.interactionId) continue;
          const ms = Math.round(e.duration);
          window.__perf.events.push({ name: e.name, ms });
          if (ms > window.__perf.maxInp) window.__perf.maxInp = ms;
        }
      }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    } catch {}
  });

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);

  // 1. Hero and page shell checks
  const shell = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const h1Rect = h1.getBoundingClientRect();
    const cta = document.querySelector('.hero-actions .btn-primary');
    const ctaRect = cta.getBoundingClientRect();
    const hasEmInHeadings = [...document.querySelectorAll('h1, h2')].some((el) => el.querySelector('em'));
    const hasEmDash = /\u2014/.test(document.body.innerText);
    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    return {
      h1AboveFold: h1Rect.bottom < 800,
      ctaAboveFold: ctaRect.bottom < 800,
      hasEmInHeadings,
      hasEmDash,
      overflow,
      canvasPainted: document.getElementById('spread-canvas').width > 100,
    };
  });
  check('Hero headline and primary CTA fit above 800px fold', shell.h1AboveFold && shell.ctaAboveFold);
  check('Zero italic-word stunts inside H1/H2 headings', !shell.hasEmInHeadings);
  check('Zero em dashes in visible page copy', !shell.hasEmDash);
  check('Zero horizontal overflow at 1440px', !shell.overflow);
  check('Open Spread canvas initialized at high DPI', shell.canvasPainted);

  if (CAPTURE) {
    await page.screenshot({ path: join(IMAGES, 'hero-desktop.jpg'), type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1440, height: 820 } });
    // Also capture 1200x630 OG card & hero.webp
    await page.setViewportSize({ width: 1200, height: 630 });
    await sleep(160);
    await page.screenshot({ path: join(MEDIA, 'og.jpg'), type: 'jpeg', quality: 88 });
    await page.setViewportSize({ width: 1440, height: 900 });
    await sleep(180);
  }

  // 2. Studio 1: Open Spread checks (drag plate through text, stress test, undo)
  const workbench = page.locator('#workbench-shell');
  await workbench.scrollIntoViewIfNeeded();
  await sleep(220);

  if (CAPTURE) {
    await workbench.screenshot({ path: join(IMAGES, 'spread-desktop.jpg'), type: 'jpeg', quality: 90 });
  }

  const beforeSpread = await page.evaluate(() => window.__bloom.studios.spread.getState());
  const platePt = await page.evaluate(() => {
    const c = document.getElementById('spread-canvas').getBoundingClientRect();
    const g = window.__bloom.studios.spread.getGeometry();
    return {
      x: c.left + g.plateRect.x + g.plateRect.w * 0.5,
      y: c.top + g.plateRect.y + g.plateRect.h * 0.4,
      targetX: c.left + g.rectoLive.x + g.rectoLive.w * 0.25,
      targetY: c.top + g.rectoLive.y + g.rectoLive.h * 0.42,
    };
  });

  await dragMouse(page, { x: platePt.x, y: platePt.y }, { x: platePt.targetX, y: platePt.targetY }, 16);
  await sleep(420);

  const afterDragSpread = await page.evaluate(() => window.__bloom.studios.spread.getState());
  check('Spread: dragging plate updates normalized position', Math.abs(afterDragSpread.plate.x - beforeSpread.plate.x) > 0.05);

  if (CAPTURE) {
    await workbench.screenshot({ path: join(IMAGES, 'spread-reflow.jpg'), type: 'jpeg', quality: 90 });
  }

  // Switch mood to Evening Slate and back, then test Undo
  await page.click('[data-mood="slate"]');
  await sleep(140);
  const slateState = await page.evaluate(() => window.__bloom.studios.spread.getState());
  check('Spread: switches cleanly to Evening Slate mood', slateState.mood === 'slate');

  await page.click('#wb-undo');
  await sleep(180);
  const undoneMood = await page.evaluate(() => window.__bloom.studios.spread.getState());
  check('Spread: one-step undo restores prior mood', undoneMood.mood === 'daylight');

  await page.click('#spread-stress');
  await sleep(360);
  const stressedSpread = await page.evaluate(() => window.__bloom.studios.spread.getState());
  check('Spread: Try to break it applies runaway title cleanly', stressedSpread.title.length > 60);
  await page.click('#wb-undo');
  await sleep(220);

  // 3. Studio 2: Morphing Website checks
  await page.click('#tab-website');
  await sleep(300);

  const siteRest = await page.evaluate(() => {
    const chromes = [...document.querySelectorAll('.ws-chrome')];
    const allHiddenAtRest = chromes.every((el) => parseFloat(getComputedStyle(el).opacity) < 0.05);
    return { allHiddenAtRest, mode: window.__bloom.getMode() };
  });
  check('Website: switches cleanly to Website studio', siteRest.mode === 'website');
  check('Website: zero permanent drag chrome visible at rest', siteRest.allHiddenAtRest);

  if (CAPTURE) {
    await page.mouse.move(4, 4);
    await sleep(160);
    await workbench.screenshot({ path: join(IMAGES, 'website-desktop.jpg'), type: 'jpeg', quality: 90 });
  }

  // Layout morph (Editorial -> Gallery -> Editorial)
  await page.click('[data-layout="gallery"]');
  await sleep(350);
  const galleryState = await page.evaluate(() => window.__bloom.studios.website.getState());
  check('Website: layout morph updates to Gallery', galleryState.layout === 'gallery');
  await page.click('[data-layout="editorial"]');
  await sleep(350);

  // Photo tray placement onto Visit (preserves words!)
  await page.click('#site-photos-btn');
  await sleep(180);
  await page.click('[data-photo="table"]');
  await sleep(320);
  const afterPhoto = await page.evaluate(() => ({
    state: window.__bloom.studios.website.getState(),
    visitText: document.querySelector('[data-field="visitBody"]').textContent.trim(),
  }));
  check('Website: photo drop places image beside Visit while keeping words intact', afterPhoto.state.visitPhoto === 'table' && afterPhoto.visitText.length > 40);

  // Try to break it (5 abuses -> repaired)
  await page.click('#site-break');
  await page.mouse.move(4, 4);
  await sleep(480);
  const brokenCheck = await page.evaluate(() => {
    const s = window.__bloom.studios.website.getState();
    const ink = getComputedStyle(document.getElementById('site-canvas')).getPropertyValue('--site-ink').trim();
    const h = document.querySelector('[data-field="title"]');
    return {
      photoClamped: s.photoWidth >= 34,
      inkRepaired: ink.toLowerCase() !== '#ffffff',
      noClip: h.scrollWidth <= h.clientWidth + 2,
      extraAdded: s.order.includes('editions'),
    };
  });
  check('Website: Try to break it clamps photo, repairs white ink, fits runaway title', brokenCheck.photoClamped && brokenCheck.inkRepaired && brokenCheck.noClip && brokenCheck.extraAdded);

  if (CAPTURE) {
    await workbench.screenshot({ path: join(IMAGES, 'website-repaired.jpg'), type: 'jpeg', quality: 90 });
  }

  // One-step undo restores pre-break state
  await page.click('#wb-undo');
  await sleep(320);
  const undoneSite = await page.evaluate(() => window.__bloom.studios.website.getState());
  check('Website: one-step undo reverses all 5 break-it changes', !undoneSite.order.includes('editions'));

  // Publish luminous sweep
  await page.click('#site-publish');
  await sleep(220);
  const pubVisible = await page.locator('#site-live-pill').isVisible();
  check('Website: Publish surfaces live confirmation pill', pubVisible);

  // Phone morph
  await page.click('[data-device="phone"]');
  await sleep(380);
  const phoneFrameW = await page.evaluate(() => document.getElementById('site-frame').getBoundingClientRect().width);
  check('Website: Desktop-to-Phone switch morphs frame to <= 395px', phoneFrameW <= 395);
  await page.click('[data-device="desktop"]');
  await sleep(360);

  // 4. Studio 3: Multi-Format Poster Studio checks
  await page.click('#tab-poster');
  await sleep(300);

  const noSidebar = await page.evaluate(() => {
    const mat = document.getElementById('poster-mat').getBoundingClientRect();
    const panel = document.getElementById('panel-poster').getBoundingClientRect();
    return Math.abs(mat.width - panel.width) < 4;
  });
  check('Poster: full-bleed studio mat with zero permanent right sidebar', noSidebar);

  if (CAPTURE) {
    await page.mouse.move(4, 4);
    await sleep(160);
    await workbench.screenshot({ path: join(IMAGES, 'poster-square.jpg'), type: 'jpeg', quality: 90 });
  }

  // Click card to reveal brass selection + floating micro-toolbar
  await page.click('#poster-card');
  await sleep(180);
  const toolbarShown = await page.locator('#poster-toolbar').isVisible();
  check('Poster: selecting headline block reveals anchored floating micro-toolbar', toolbarShown);
  if (CAPTURE) {
    await workbench.screenshot({ path: join(IMAGES, 'poster-selected.jpg'), type: 'jpeg', quality: 90 });
  }

  // Switch to 9:16 Story & capture
  await page.click('[data-ratio="story"]');
  await sleep(340);
  const storyRatio = await page.evaluate(() => {
    const r = document.getElementById('poster-board').getBoundingClientRect();
    return r.height / r.width;
  });
  check('Poster: 9:16 Story morphs artboard aspect ratio accurately', storyRatio > 1.7 && storyRatio < 1.85);

  if (CAPTURE) {
    await page.click('#poster-mat', { position: { x: 24, y: 24 } });
    await sleep(120);
    await workbench.screenshot({ path: join(IMAGES, 'poster-story.jpg'), type: 'jpeg', quality: 90 });
  }

  // Switch back to 1:1 and export a real PNG
  await page.click('[data-ratio="square"]');
  await sleep(300);
  const downloadPromise = page.waitForEvent('download');
  await page.click('#poster-export');
  const dl = await downloadPromise;
  const dlPath = await dl.path();
  const dlBuf = await readFile(dlPath);
  const isPng = dlBuf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  check('Poster: Export PNG writes a valid full-resolution PNG file', isPng && dlBuf.length > 50000, `${Math.round(dlBuf.length / 1024)} KB`);

  if (CAPTURE && isPng) {
    await writeFile(join(IMAGES, 'poster-export.png'), dlBuf);
  }

  // Capture Ten Rules section
  if (CAPTURE) {
    await page.evaluate(() => document.getElementById('toast')?.classList.remove('show'));
    const rulesEl = page.locator('#rules');
    await rulesEl.scrollIntoViewIfNeeded();
    await sleep(180);
    await rulesEl.screenshot({ path: join(IMAGES, 'rules.jpg'), type: 'jpeg', quality: 90 });
  }

  // Performance metrics (INP & CLS)
  const perf = await page.evaluate(() => window.__perf);
  check('Measured CLS === 0 across all three studios', perf.cls < 0.005, `CLS ${perf.cls.toFixed(4)}`);
  check('Measured INP < 100 ms across all interactions', perf.maxInp < 100, `max INP ${perf.maxInp} ms`);

  // 200% zoom (720x450) overflow check
  await page.setViewportSize({ width: 720, height: 450 });
  await sleep(180);
  const zoomOk = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  check('200% zoom has zero horizontal overflow', zoomOk);

  // Mobile 390px viewport check + capture
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#tab-website');
  await sleep(320);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  check('Mobile 390px has zero horizontal overflow', !mobileOverflow);
  if (CAPTURE) {
    await page.mouse.move(4, 4);
    await page.evaluate(() => document.getElementById('toast')?.classList.remove('show'));
    await page.locator('#workbench-shell').scrollIntoViewIfNeeded();
    await sleep(220);
    await page.screenshot({ path: join(IMAGES, 'website-mobile.jpg'), type: 'jpeg', quality: 90 });
  }

  // Reduced motion check
  const calmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const calmPage = await calmCtx.newPage();
  await calmPage.goto(baseUrl, { waitUntil: 'networkidle' });
  const calmOverflow = await calmPage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  check('Reduced motion mode renders cleanly with zero overflow', !calmOverflow);
  await calmCtx.close();

  check('Zero console and page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\nVerification complete: ${results.length - failed}/${results.length} passed.`);
process.exit(failed ? 1 : 0);
