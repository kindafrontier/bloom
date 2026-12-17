#!/usr/bin/env node
// Records the live playground from the hero to the flyer, then encodes a web
// MP4, an inline GIF, and a poster frame for the README and docs.
//
//   node scripts/record-demo.mjs
//
// Needs Playwright (same resolution as verify-demo.mjs) and ffmpeg on PATH.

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
try {
  playwright = require('playwright');
} catch {
  playwright = require(process.env.PLAYWRIGHT_PATH || 'playwright');
}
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
  '.txt': 'text/plain; charset=utf-8',
};

function serve() {
  return new Promise((resolveServer) => {
    const server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url, 'http://127.0.0.1');
        let rel = decodeURIComponent(url.pathname);
        if (rel.endsWith('/')) rel += 'index.html';
        const file = resolve(join(DOCS, rel));
        if (!file.startsWith(DOCS) || !existsSync(file)) {
          res.writeHead(404, { 'content-type': 'text/plain' });
          res.end('Not found');
          return;
        }
        const body = await readFile(file);
        res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
        res.end(body);
      } catch (err) {
        res.writeHead(500, { 'content-type': 'text/plain' });
        res.end(String(err));
      }
    });
    server.listen(0, '127.0.0.1', () => resolveServer(server));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function drag(page, from, to, { steps = 20, stepMs = 24, holdMs = 0 } = {}) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 4, from.y + 2, { steps: 2 });
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await page.mouse.move(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    await sleep(stepMs);
  }
  if (holdMs) await sleep(holdMs);
  await page.mouse.up();
}

async function scrollStageToTop(page) {
  await page.evaluate(() => {
    const stage = document.getElementById('play-stage');
    window.scrollTo({ top: stage.getBoundingClientRect().top + window.scrollY - 24, behavior: 'smooth' });
  });
  await sleep(900);
}

async function main() {
  for (const bin of ['ffmpeg']) {
    const found = spawnSync('sh', ['-c', `command -v ${bin}`], { encoding: 'utf8' });
    if (found.status !== 0) throw new Error(`${bin} is required on PATH to encode the demo.`);
  }

  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`.replace('127.0.0.1', '127.0.0.1');
  const rawDir = join(tmpdir(), `bloom-record-${Date.now()}`);
  await mkdir(rawDir, { recursive: true });
  await mkdir(MEDIA, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1100, height: 1250 },
    deviceScaleFactor: 1,
    recordVideo: { dir: rawDir, size: { width: 1100, height: 1250 } },
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  let rawVideo;
  try {
    await page.goto(`${base}/?fresh=1`, { waitUntil: 'networkidle' });
    // The page's demo reel is a recording of this flow; hide it so a recording never nests itself.
    await page.addStyleTag({ content: '#demo-video { visibility: hidden !important; }' });
    await sleep(1500); // hero: type settling, ambient drift

    await scrollStageToTop(page);
    await sleep(750); // clean playground

    // Drag Welcome below Visit and hold mid-drag so the seam + ghost are visible.
    const grip = await page.locator('[data-grip="hero"]').boundingBox();
    const visit = await page.locator('.blk[data-id="visit"]').boundingBox();
    await drag(
      page,
      { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 },
      { x: grip.x + 32, y: visit.y + visit.height * 0.72 },
      { steps: 26, stepMs: 26, holdMs: 360 },
    );
    await sleep(850); // spring settle

    await page.locator('#undo').click();
    await sleep(650);

    // Drop the coffee-table photo on Visit. The paragraph stays put.
    const chip = await page.locator('#photo-chip').boundingBox();
    const visitNow = await page.locator('.blk-visit').boundingBox();
    await drag(
      page,
      { x: chip.x + 34, y: chip.y + chip.height / 2 },
      { x: visitNow.x + visitNow.width * 0.7, y: visitNow.y + visitNow.height * 0.48 },
      { steps: 24, stepMs: 24, holdMs: 320 },
    );
    await sleep(1000); // photo bloom + petal ring

    await page.locator('#undo').click();
    await sleep(550);

    // Try to break it: the solver repairs all five attempts in sequence.
    await page.locator('#break-it').click();
    await page.waitForSelector('#play-stage:not([data-break])', { timeout: 15000 });
    await sleep(1100); // every attempt repaired + petals

    await page.locator('#undo').click();
    await sleep(500);

    // Flyer: move the focal point, switch to Story, hold on the result.
    await page.locator('#tab-flyer').click();
    await sleep(700);
    const photo = await page.locator('#flyer-photo').boundingBox();
    await drag(
      page,
      { x: photo.x + photo.width * 0.6, y: photo.y + photo.height * 0.36 },
      { x: photo.x + photo.width * 0.42, y: photo.y + photo.height * 0.52 },
      { steps: 18, stepMs: 24, holdMs: 200 },
    );
    await sleep(450);
    await page.locator('#flyer-ratios .seed[data-ratio="story"]').click();
    await sleep(1500);
  } finally {
    rawVideo = await page.video().path();
    await context.close();
    await browser.close();
    server.close();
  }

  if (errors.length) throw new Error(`Console or page errors during recording: ${errors.join(' | ')}`);

  const mp4 = join(MEDIA, 'bloom-demo.mp4');
  const gif = join(MEDIA, 'bloom-demo.gif');
  const poster = join(MEDIA, 'demo-poster.webp');

  const run = (args) => {
    const res = spawnSync('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' });
    if (res.status !== 0) throw new Error(`ffmpeg failed:\n${res.stderr.slice(-2000)}`);
  };

  run([
    '-y', '-i', rawVideo,
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', '-an', mp4,
  ]);

  run([
    '-y', '-sseof', '-1.2', '-i', rawVideo, '-frames:v', '1',
    '-vf', 'scale=900:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '82', poster,
  ]);

  run([
    '-y', '-i', rawVideo,
    '-vf', "fps=9,scale=600:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=64:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
    '-loop', '0', gif,
  ]);

  await rm(rawDir, { recursive: true, force: true });

  for (const file of [mp4, gif, poster]) {
    const { size } = await import('node:fs/promises').then((fs) => fs.stat(file));
    console.log(`${file}  ${(size / 1024 / 1024).toFixed(2)} MB`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
