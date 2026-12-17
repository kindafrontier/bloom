#!/usr/bin/env node
// Records one clean unedited live walkthrough across all three Bloom studios
// (Open Spread spring reflow -> Morphing Website -> Multi-Format Poster),
// then encodes docs/media/bloom-demo.mp4, bloom-demo.gif, and demo-poster.webp.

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

async function dragSmooth(page, from, to, steps = 28, stepMs = 22) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const ease = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
    await page.mouse.move(from.x + (to.x - from.x) * ease, from.y + (to.y - from.y) * ease);
    await sleep(stepMs);
  }
  await sleep(160);
  await page.mouse.up();
}

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}/?fresh=1`;
const rawDir = join(tmpdir(), `bloom-rec-${Date.now()}`);
await mkdir(rawDir, { recursive: true });
await mkdir(MEDIA, { recursive: true });

const browser = await chromium.launch({ headless: true });
let videoPath = null;

try {
  const ctx = await browser.newContext({
    viewport: { width: 1200, height: 820 },
    deviceScaleFactor: 1,
    recordVideo: { dir: rawDir, size: { width: 1200, height: 820 } },
  });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);

  // Scroll workbench cleanly into frame
  await page.evaluate(() => {
    const wb = document.getElementById('workbench-shell');
    window.scrollTo({ top: wb.getBoundingClientRect().top + window.scrollY - 22, behavior: 'instant' });
  });
  await sleep(700);

  // Scene 1: Open Spread — drag limestone plate through text so words spring-wrap live!
  const pts = await page.evaluate(() => {
    const c = document.getElementById('spread-canvas').getBoundingClientRect();
    const g = window.__bloom.studios.spread.getGeometry();
    return {
      p0: { x: c.left + g.plateRect.x + g.plateRect.w * 0.5, y: c.top + g.plateRect.y + g.plateRect.h * 0.45 },
      p1: { x: c.left + g.rectoLive.x + g.rectoLive.w * 0.28, y: c.top + g.rectoLive.y + g.rectoLive.h * 0.48 },
      p2: { x: c.left + g.versoLive.x + g.versoLive.w * 0.55, y: c.top + g.versoLive.y + g.versoLive.h * 0.58 },
      seam0: { x: c.left + g.seamX, y: c.top + g.rectoLive.y + g.rectoLive.h * 0.5 },
      seam1: { x: c.left + g.rectoLive.x + g.rectoLive.w * 0.36, y: c.top + g.rectoLive.y + g.rectoLive.h * 0.5 },
    };
  });

  await dragSmooth(page, pts.p0, pts.p1, 28, 22);
  await sleep(650);
  await dragSmooth(page, pts.p1, pts.p2, 30, 22);
  await sleep(650);
  await page.click('[data-mood="slate"]');
  await sleep(800);
  await page.click('#wb-undo');
  await sleep(450);
  await page.click('#wb-undo');
  await sleep(650);

  // Scene 2: Morphing Website — layout morph, photo drop, Try to break it, Phone morph
  await page.click('#tab-website');
  await sleep(750);
  await page.click('[data-layout="gallery"]');
  await sleep(850);
  await page.click('[data-layout="editorial"]');
  await sleep(700);
  await page.click('#site-break');
  await sleep(1100);
  await page.click('#wb-undo');
  await sleep(700);
  await page.click('[data-device="phone"]');
  await sleep(900);
  await page.click('[data-device="desktop"]');
  await sleep(700);
  await page.click('#site-publish');
  await sleep(950);

  // Scene 3: Multi-Format Poster — drag card to magnetic snap, switch 4:5 -> 9:16 -> 1:1
  await page.click('#tab-poster');
  await sleep(700);
  const cardBox = await page.locator('#poster-card').boundingBox();
  if (cardBox) {
    await dragSmooth(
      page,
      { x: cardBox.x + cardBox.width / 2, y: cardBox.y + 20 },
      { x: cardBox.x + cardBox.width / 2, y: cardBox.y - 110 },
      22,
      20,
    );
  }
  await sleep(650);
  await page.click('[data-ratio="portrait"]');
  await sleep(750);
  await page.click('[data-ratio="story"]');
  await sleep(850);
  await page.click('[data-ratio="square"]');
  await sleep(750);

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

run('ffmpeg', [
  '-y', '-ss', '0.6', '-i', videoPath,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '22',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4,
]);

run('ffmpeg', [
  '-y', '-ss', '1.4', '-i', mp4, '-frames:v', '1',
  '-vf', 'scale=1000:-1', '-quality', '86', poster,
]);

run('ffmpeg', [
  '-y', '-i', mp4,
  '-vf', 'fps=12,scale=840:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3',
  gif,
]);

await rm(rawDir, { recursive: true, force: true });
console.log('Recorded bloom-demo.mp4, bloom-demo.gif, and demo-poster.webp.');
