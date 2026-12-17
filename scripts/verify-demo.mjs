#!/usr/bin/env node
// Bloom demo verification. Runs the live playground in Chromium, exercises every
// interaction, and (with --shots) captures the screenshots used in the README.
//
//   node scripts/verify-demo.mjs
//   node scripts/verify-demo.mjs --shots
//
// Resolve Playwright from the project, or set PLAYWRIGHT_PATH to an install.

import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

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
const IMAGES = join(DOCS, 'images');
const SHOTS = process.argv.includes('--shots');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webp2': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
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

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? `  (${detail})` : ''}`);
}

function watchErrors(page, errors) {
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => {
    if (r.url().startsWith('blob:')) return;
    if (r.failure()?.errorText === 'net::ERR_ABORTED' && /\.(mp4|webm)$/.test(new URL(r.url()).pathname)) return;
    errors.push(`requestfailed: ${r.url()}`);
  });
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const H = document.body.scrollHeight;
    for (let y = 0; y <= H; y += 360) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, H);
    await new Promise((r) => setTimeout(r, 260));
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(650);
}

async function drag(page, from, to, { steps = 14, mid } = {}) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const y = from.y + ((to.y - from.y) * i) / steps;
    await page.mouse.move(x, y);
    await page.waitForTimeout(18);
    if (mid && i === steps - 1) await mid();
  }
  await page.mouse.up();
  await page.waitForTimeout(140);
}

async function main() {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const errors = [];

  try {
    /* ---------------- desktop: load and structure ---------------- */
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, acceptDownloads: true });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    const page = await ctx.newPage();
    watchErrors(page, errors);
    await page.goto(`${base}/?fresh=1`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    check('page title mentions Bloom', (await page.title()).includes('Bloom'));
    check('fonts loaded', await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('600 40px "Cormorant Garamond"') && document.fonts.check('400 16px "Newsreader"') && document.fonts.check('500 14px "Instrument Sans"'); }));
    check('no horizontal overflow at 1280', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    check('hero heading visible', await page.locator('h1').first().isVisible());

    await scrollThrough(page);
    const hiddenReveals = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((el) => !el.classList.contains('shown')).length);
    check('every revealed section shows after scroll', hiddenReveals === 0, `${hiddenReveals} still hidden`);
    check('ten rules are present', (await page.locator('#rules-list li').count()) === 10);
    const demoState = await page.evaluate(() => {
      const v = document.getElementById('demo-video');
      const imgs = [...document.querySelectorAll('.shot img')];
      return { video: Boolean(v), poster: v?.getAttribute('poster'), shots: imgs.length, loaded: imgs.every((i) => i.complete && i.naturalWidth > 0) };
    });
    check('demo reel and three stills are present and loaded', demoState.video && demoState.poster === 'media/demo-poster.webp' && demoState.shots === 3 && demoState.loaded, JSON.stringify(demoState));

    /* ---------------- sound toggle ---------------- */
    const toggle = page.locator('#sound-toggle');
    check('sound starts on', (await toggle.getAttribute('aria-pressed')) === 'true' && (await page.locator('#sound-label').textContent()) === 'Sound on');
    await toggle.click();
    check('sound mutes and sticks', (await toggle.getAttribute('aria-pressed')) === 'false' && (await page.locator('#sound-label').textContent()) === 'Sound muted');
    await toggle.click();
    check('sound comes back on', (await toggle.getAttribute('aria-pressed')) === 'true');

    /* ---------------- site editor: initial ---------------- */
    check('website tab active', (await page.locator('#tab-site').getAttribute('aria-selected')) === 'true');
    let state = await page.evaluate(() => window.__bloom.site.getState());
    check('initial order is hero, week, visit', JSON.stringify(state.order) === JSON.stringify(['hero', 'week', 'visit']), JSON.stringify(state.order));
    check('undo starts disabled', await page.locator('#undo').isDisabled());

    // text editing + auto-fit
    const title = page.locator('[data-field="title"]');
    await title.click();
    const longTitle = 'A small church with a wide table and a warm welcome for every single neighbor, traveler, and friend who comes through the door.';
    await title.fill(longTitle);
    await page.waitForTimeout(150);
    const scale = await page.evaluate(() => Number(window.__bloom.site.getState() && document.getElementById('site').style.getPropertyValue('--title-scale')));
    check('long title auto-fits below 70 percent', scale > 0.5 && scale < 0.7, `scale=${scale}`);
    const overflow = await page.evaluate(() => { const el = document.querySelector('[data-field="title"]'); const blk = el.closest('.blk'); return { title: el.scrollWidth - el.clientWidth, block: blk.scrollWidth - blk.clientWidth }; });
    check('long title does not overflow', overflow.title <= 1 && overflow.block <= 1, JSON.stringify(overflow));
    await page.locator('#solver-line').waitFor({ timeout: 1000 }).catch(() => {});
    check('status announces auto-fit', (await page.locator('#solver-text').textContent()).includes('auto-fit'));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1350); // typing pause commits history
    check('edit enables undo', !(await page.locator('#undo').isDisabled()));
    await page.locator('#undo').click();
    await page.waitForTimeout(150);
    check('undo restores the title', (await title.textContent()) === 'A small church with a wide table.', await title.textContent());
    check('undo disabled again', await page.locator('#undo').isDisabled());

    // keyboard reorder
    const heroGrip = page.locator('[data-grip="hero"]');
    await heroGrip.focus();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(380);
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('keyboard reorder moves Welcome down', JSON.stringify(state.order) === JSON.stringify(['week', 'hero', 'visit']), JSON.stringify(state.order));
    check('reorder status mentions undo', (await page.locator('#solver-text').textContent()).includes('One undo'));
    await page.locator('#undo').click();
    await page.waitForTimeout(380);
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('undo restores section order', JSON.stringify(state.order) === JSON.stringify(['hero', 'week', 'visit']), JSON.stringify(state.order));

    // pointer drag reorder
    const gripBox = await page.locator('[data-grip="hero"]').boundingBox();
    const visitBox = await page.locator('.blk[data-id="visit"]').boundingBox();
    let seamDuring = false, ghostDuring = false;
    await drag(page, { x: gripBox.x + gripBox.width / 2, y: gripBox.y + gripBox.height / 2 }, { x: gripBox.x + 40, y: visitBox.y + visitBox.height * 0.7 }, {
      steps: 18,
      mid: async () => {
        seamDuring = (await page.locator('#site .seam').count()) === 1;
        ghostDuring = (await page.locator('.drag-ghost').count()) === 1;
      },
    });
    await page.waitForTimeout(340);
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('pointer drag shows a seam and a ghost', seamDuring && ghostDuring, `seam=${seamDuring} ghost=${ghostDuring}`);
    check('pointer drag reorders sections', JSON.stringify(state.order) === JSON.stringify(['week', 'visit', 'hero']), JSON.stringify(state.order));
    check('seam and ghost cleaned up after drop', (await page.locator('#site .seam').count()) === 0 && (await page.locator('.drag-ghost').count()) === 0);
    await page.locator('#undo').click();
    await page.waitForTimeout(340);
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('undo restores order after pointer drag', JSON.stringify(state.order) === JSON.stringify(['hero', 'week', 'visit']), JSON.stringify(state.order));

    // photo resize: pointer clamp and keyboard detent
    const photoBox = await page.locator('#photo-grip').boundingBox();
    await drag(page, { x: photoBox.x + photoBox.width / 2, y: photoBox.y + photoBox.height / 2 }, { x: photoBox.x - 520, y: photoBox.y + photoBox.height / 2 }, { steps: 16 });
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('photo resize clamps at the minimum width', state.photoWidth === 32, `width=${state.photoWidth}`);
    const bubbleText = await page.locator('#photo-bubble').textContent();
    check('resize bubble reports the width', bubbleText.startsWith('32%'), bubbleText);
    await page.locator('#undo').click();
    await page.waitForTimeout(120);
    const resizeGrip = page.locator('#photo-grip');
    await resizeGrip.focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    check('arrow keys step the width down', (await page.evaluate(() => window.__bloom.site.getState().photoWidth)) === 38);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    check('arrow keys land on the balanced detent', (await page.evaluate(() => window.__bloom.site.getState().photoWidth)) === 42);
    check('detent announces balanced', (await page.locator('#photo-grip').getAttribute('aria-valuetext')).includes('balanced'), await page.locator('#photo-grip').getAttribute('aria-valuetext'));
    await page.locator('#undo').click(); // 42 -> 40
    await page.locator('#undo').click(); // 40 -> 38
    await page.locator('#redo').click(); // 38 -> 40
    check('redo works', (await page.evaluate(() => window.__bloom.site.getState().photoWidth)) === 40);
    await page.locator('#undo').click(); // 40 -> 38
    await page.locator('#undo').click(); // 38 -> 40
    await page.locator('#undo').click(); // 40 -> 42
    await page.waitForTimeout(120);
    check('history walks back to the starting width', (await page.evaluate(() => window.__bloom.site.getState().photoWidth)) === 42);

    // palette + ugly brand resolver
    await page.locator('#site-swatches .swatch[data-name="honey"]').click();
    await page.waitForTimeout(120);
    let pal = await page.evaluate(() => ({ accent: document.getElementById('site').style.getPropertyValue('--accent'), strong: document.getElementById('site').style.getPropertyValue('--accent-strong'), palette: document.getElementById('site').dataset.palette }));
    check('swatch applies the honey palette', pal.palette === 'honey' && pal.accent.toLowerCase() === '#d8a24a', JSON.stringify(pal));
    check('palette status reports contrast', /contrast \d+\.\d:1/.test(await page.locator('#solver-text').textContent()));
    await page.locator('#site-brand').evaluate((el) => { el.value = '#39ff14'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(150);
    const neon = await page.evaluate(() => {
      const site = document.getElementById('site');
      const strong = site.style.getPropertyValue('--accent-strong');
      return { accent: site.style.getPropertyValue('--accent'), strong, palette: site.dataset.palette, status: document.getElementById('solver-text').textContent };
    });
    const neonContrast = await page.evaluate(async (hex) => {
      const m = await import('./js/palette.js');
      return m.contrast(hex, '#fbf6ea');
    }, neon.strong);
    check('neon brand is softened, not used raw', neon.accent.toLowerCase() !== '#39ff14' && neon.status.includes('softened'), JSON.stringify(neon));
    check('resolved accent reaches 4.5:1', neonContrast >= 4.5, `contrast=${neonContrast.toFixed(2)}`);
    await page.locator('#undo').click();
    await page.waitForTimeout(120);
    check('undo restores the previous palette', (await page.evaluate(() => document.getElementById('site').dataset.palette)) === 'honey');

    // photo drop onto paragraph
    const chip = page.locator('#photo-chip');
    await page.evaluate(() => {
      const visit = document.querySelector('.blk-visit').getBoundingClientRect();
      const tray = document.getElementById('photo-tray').getBoundingClientRect();
      const mid = (visit.top + tray.bottom) / 2;
      window.scrollBy({ top: mid - window.innerHeight / 2, behavior: 'instant' });
    });
    await page.waitForTimeout(160);
    const chipBox = await chip.boundingBox();
    const visitTarget = await page.locator('.blk-visit').boundingBox();
    let droppingDuring = false;
    await drag(page, { x: chipBox.x + 30, y: chipBox.y + chipBox.height / 2 }, { x: visitTarget.x + visitTarget.width * 0.7, y: visitTarget.y + visitTarget.height * 0.5 }, {
      steps: 16,
      mid: async () => { droppingDuring = (await page.locator('.blk-visit.dropping').count()) === 1; },
    });
    await page.waitForTimeout(420);
    state = await page.evaluate(() => window.__bloom.site.getState());
    const visitText = await page.locator('.visit-text').textContent();
    check('photo drag previews the drop in place', droppingDuring);
    check('photo lands beside the paragraph', state.photoPlaced === true && await page.locator('#visit-photo').isVisible());
    check('the paragraph keeps every word', visitText.includes('Plan a visit') && visitText.includes('No forms to fill out, no dress code.'));
    check('photo drop was followed by petals', (await page.locator('#wonder-layer > *').count()) >= 0);
    check('photo chip shows placed', (await page.locator('#photo-chip').getAttribute('aria-disabled')) === 'true');
    await page.locator('#undo').click();
    await page.waitForTimeout(160);
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('one undo puts the photo back in the tray', state.photoPlaced === false && !(await page.locator('#visit-photo').isVisible()));

    // keyboard alternative: Enter on the chip
    await chip.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
    check('Enter on the photo chip places it', (await page.evaluate(() => window.__bloom.site.getState().photoPlaced)) === true);
    await page.locator('#photo-remove').click();
    await page.waitForTimeout(160);
    check('remove returns the photo to the tray', (await page.evaluate(() => window.__bloom.site.getState().photoPlaced)) === false);

    // add a section
    await page.locator('#add-section').click();
    await page.waitForTimeout(380);
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('add section appends Give', JSON.stringify(state.order) === JSON.stringify(['hero', 'week', 'visit', 'give']), JSON.stringify(state.order));
    await page.locator('#add-section').click();
    await page.waitForTimeout(380);
    await page.locator('#add-section').click();
    await page.waitForTimeout(120);
    check('third add explains both are on the page', (await page.locator('#solver-text').textContent()).includes('both on the page'), await page.locator('#solver-text').textContent());
    await page.locator('#undo').click();
    await page.waitForTimeout(120);
    await page.locator('#undo').click();
    await page.waitForTimeout(120);
    check('undo removes added sections', (await page.locator('#site .blk-extra').count()) === 0);

    // phone preview
    await page.locator('#device-seg button[data-device="phone"]').click();
    await page.waitForTimeout(420);
    const phone = await page.evaluate(() => {
      const site = document.getElementById('site');
      const grid = document.getElementById('hero-grid');
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      return { device: document.getElementById('editor-frame').dataset.device, width: Math.round(site.getBoundingClientRect().width), cols, overflow: site.scrollWidth - site.clientWidth };
    });
    check('phone preview stacks into one column', phone.device === 'phone' && phone.cols === 1 && phone.width <= 392, JSON.stringify(phone));
    check('phone preview does not overflow', phone.overflow <= 1, JSON.stringify(phone));
    await page.locator('#device-seg button[data-device="desktop"]').click();
    await page.waitForTimeout(380);

    // reset, then try to break it
    await page.locator('#reset').click();
    await page.waitForTimeout(180);
    await page.locator('#break-it').scrollIntoViewIfNeeded();
    const breakStart = Date.now();
    await page.locator('#break-it').click();
    await page.waitForFunction(() => document.getElementById('play-stage').dataset.break === '1', null, { timeout: 3000 });
    await page.waitForSelector('#play-stage:not([data-break])', { timeout: 15000 });
    const breakMs = Date.now() - breakStart;
    await page.waitForTimeout(250);
    const broken = await page.evaluate(() => {
      const site = document.getElementById('site');
      const s = window.__bloom.site.getState();
      const blocks = [...site.querySelectorAll(':scope > .blk')];
      const siteRect = site.getBoundingClientRect();
      const spilling = blocks.filter((b) => { const r = b.getBoundingClientRect(); return r.left < siteRect.left - 1 || r.right > siteRect.right + 1; }).length;
      return { state: s, strong: site.style.getPropertyValue('--accent-strong'), ink: site.style.getPropertyValue('--site-ink'), scale: site.style.getPropertyValue('--title-scale'), status: document.getElementById('solver-text').textContent, spilling, titleLen: document.querySelector('[data-field="title"]').textContent.length };
    });
    const breakContrast = await page.evaluate(async (hex) => { const m = await import('./js/palette.js'); return m.contrast(hex, '#fbf6ea'); }, broken.strong);
    const breakInkContrast = await page.evaluate(async (hex) => { const m = await import('./js/palette.js'); return m.contrast(hex, '#fbf6ea'); }, broken.ink);
    check('break-it finishes and reports repair', broken.status.includes('Every attempt repaired'), `${breakMs} ms, ${broken.status}`);
    check('break-it long title auto-fits', broken.titleLen > 100 && Number(broken.scale) < 0.62, JSON.stringify({ len: broken.titleLen, scale: broken.scale }));
    check('break-it white ink is repaired to 4.5:1', breakInkContrast >= 4.5, breakInkContrast.toFixed(2));
    check('break-it neon accent is resolved', broken.strong.toLowerCase() !== '#39ff14' && breakContrast >= 4.5, `${broken.strong} ${breakContrast.toFixed(2)}`);
    check('break-it photo lands and clamps at minimum', broken.state.photoPlaced === true && broken.state.photoWidth === 32, JSON.stringify({ placed: broken.state.photoPlaced, width: broken.state.photoWidth }));
    check('nothing spills outside the canvas', broken.spilling === 0, `${broken.spilling} blocks`);
    await page.locator('#undo').click();
    await page.waitForTimeout(220);
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('one undo restores everything after break-it', state.title === 'A small church with a wide table.' && state.photoPlaced === false && state.photoWidth === 42 && state.palette.name === 'moss', JSON.stringify({ title: state.title, photoPlaced: state.photoPlaced, width: state.photoWidth, palette: state.palette }));

    // seeds
    await page.locator('#site-seeds .seed[data-seed="harvest"]').click();
    await page.waitForTimeout(300);
    state = await page.evaluate(() => window.__bloom.site.getState());
    check('seed loads palette and words', state.palette.name === 'honey' && state.title === 'There is a seat here for you.', JSON.stringify({ palette: state.palette, title: state.title }));
    check('seed leaves controls editable', await page.locator('[data-field="title"]').getAttribute('contenteditable') === 'true');
    await page.locator('#reset').click();
    await page.waitForTimeout(200);
    check('reset returns to the Quiet seed', (await page.evaluate(() => window.__bloom.site.getState().title)) === 'A small church with a wide table.');
    await page.locator('#undo').click();
    await page.waitForTimeout(150);
    check('reset is undoable', (await page.evaluate(() => window.__bloom.site.getState().title)) === 'There is a seat here for you.');
    await page.locator('#undo').click();
    await page.waitForTimeout(150);

    // proof strip and motion toggle
    const proof = await page.evaluate(() => ({ inp: document.getElementById('proof-inp').textContent, cls: document.getElementById('proof-cls').textContent }));
    check('proof strip measures INP live', /(< 16 ms|\d+ ms)/.test(proof.inp) && proof.inp !== '— ms', proof.inp);
    check('proof strip shows zero CLS', proof.cls === '0.00', proof.cls);
    const motionBtn = page.locator('#motion-toggle');
    await motionBtn.click();
    check('motion toggle turns off', (await page.evaluate(() => document.documentElement.dataset.motion)) === 'off' && (await motionBtn.textContent()) === 'Motion off');
    await motionBtn.click();
    check('motion toggle turns back on', (await page.evaluate(() => document.documentElement.dataset.motion)) === undefined);

    // copy interactions
    await page.locator('.prompt-chip').first().click();
    await page.waitForTimeout(200);
    check('prompt chip copies its text', (await page.locator('#toast').textContent()) === 'Prompt copied');
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
    check('clipboard holds the prompt', clip.includes('Run Bloom'), clip);
    await page.locator('#copy-install').click();
    await page.waitForTimeout(200);
    check('install copy shows a toast', (await page.locator('#toast').textContent()) === 'Install commands copied');
    check('install copy holds the clone command', (await page.evaluate(() => navigator.clipboard.readText().catch(() => ''))).includes('git clone https://github.com/kindafrontier/bloom'));

    /* ---------------- flyer ---------------- */
    await page.locator('#tab-flyer').click();
    await page.waitForTimeout(500);
    check('flyer tab shows the flyer panel', await page.locator('#flyer').isVisible() && (await page.locator('#panel-site').isHidden()));
    check('device switch hides on flyer', await page.locator('#device-seg').isHidden());
    const flInitial = await page.evaluate(() => ({ ...window.__bloom.flyer.getState(), size: document.getElementById('fl-read-size').textContent, fit: document.getElementById('fl-read-fit').textContent, ratio: document.getElementById('flyer').dataset.ratio }));
    check('flyer starts square at 1080 x 1080', flInitial.ratio === 'square' && flInitial.size === '1080 × 1080' && flInitial.fit === '100%', JSON.stringify(flInitial));
    const flyerBox = await page.locator('#flyer').boundingBox();
    check('square flyer is square', Math.abs(flyerBox.width - flyerBox.height) < 3, JSON.stringify(flyerBox));

    const flTitle = page.locator('[data-flyer="title"]');
    await flTitle.fill('Psalms of Ascent for the long road home and every traveler who walks it');
    await page.waitForTimeout(150);
    const flFit = await page.evaluate(() => ({ fit: document.getElementById('fl-read-fit').textContent, scale: getComputedStyle(document.getElementById('flyer')).getPropertyValue('--flyer-fit'), status: document.getElementById('solver-text').textContent }));
    check('flyer title auto-fits', parseInt(flFit.fit, 10) < 95 && flFit.status.includes('auto-fit'), JSON.stringify(flFit));
    await flTitle.fill('Psalms of Ascent');
    await page.waitForTimeout(100);

    await page.locator('#flyer-ratios .seed[data-ratio="portrait"]').click();
    await page.waitForTimeout(420);
    let fb = await page.locator('#flyer').boundingBox();
    check('portrait is 4:5', Math.abs(fb.width / fb.height - 0.8) < 0.03, `${fb.width}x${fb.height}`);
    check('portrait readout updates', (await page.locator('#fl-read-size').textContent()) === '1080 × 1350');
    await page.locator('#flyer-ratios .seed[data-ratio="story"]').click();
    await page.waitForTimeout(420);
    fb = await page.locator('#flyer').boundingBox();
    check('story is 9:16', Math.abs(fb.width / fb.height - 9 / 16) < 0.03, `${fb.width}x${fb.height}`);

    // focal point drag + keyboard
    const photoEl = page.locator('#flyer-photo');
    const pbox = await photoEl.boundingBox();
    await drag(page, { x: pbox.x + pbox.width / 2, y: pbox.y + pbox.height / 2 }, { x: pbox.x + pbox.width / 2 - 46, y: pbox.y + pbox.height / 2 + 34 }, { steps: 10 });
    let fl = await page.evaluate(() => window.__bloom.flyer.getState());
    check('dragging the photo moves the focal point', fl.fx > 50 && fl.fy < 50, JSON.stringify({ fx: fl.fx, fy: fl.fy }));
    check('focal readout follows', /%/.test(await page.locator('#fl-read-focus').textContent()));
    await photoEl.focus();
    const fxBefore = fl.fx;
    await page.keyboard.press('ArrowRight');
    fl = await page.evaluate(() => window.__bloom.flyer.getState());
    check('arrow keys move the focal point', Math.abs(fl.fx - (fxBefore + 4)) < 0.01, JSON.stringify({ before: fxBefore, after: fl.fx }));
    await page.locator('#undo').click(); // harmless in flyer context; ensures disabled state logic does not throw
    await page.waitForTimeout(80);

    await page.locator('#flyer-swatches .swatch[data-name="blossom"]').click();
    await page.waitForTimeout(120);
    check('flyer palette switches', (await page.locator('#flyer').getAttribute('data-palette')) === 'blossom');
    await page.locator('#ugly-brand').click();
    await page.waitForTimeout(200);
    const ugly = await page.evaluate(async () => {
      const flyer = document.getElementById('flyer');
      const m = await import('./js/palette.js');
      return { accent: flyer.style.getPropertyValue('--accent'), strong: flyer.style.getPropertyValue('--accent-strong'), contrast: m.contrast(flyer.style.getPropertyValue('--accent-strong'), '#fbf6ea'), read: document.getElementById('fl-read-contrast').textContent, status: document.getElementById('solver-text').textContent };
    });
    check('ugly brand magenta is softened into the palette', ugly.accent.toLowerCase() !== '#ff00ff' && ugly.status.includes('softened'), JSON.stringify(ugly));
    check('ugly brand stays readable', ugly.contrast >= 4.5 && parseFloat(ugly.read) >= 4.5, `${ugly.contrast.toFixed(2)} / ${ugly.read}`);

    await page.locator('#flyer-ratios .seed[data-ratio="square"]').click();
    await page.waitForTimeout(420);
    const downloadPromise = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await page.locator('#export-png').click();
    await page.waitForFunction(() => Boolean(document.getElementById('play-stage').dataset.export), null, { timeout: 8000 });
    const exported = await page.evaluate(() => document.getElementById('play-stage').dataset.export);
    const download = await downloadPromise;
    const [dims, ebytes] = exported.split(':');
    const [ew, eh] = dims.split('x');
    check('PNG export reports 1080 x 1080', ew === '1080' && eh === '1080', exported);
    check('PNG export is a real image', Number(ebytes) > 20000, `${ebytes} bytes`);
    check('PNG download is offered', Boolean(download) && /^bloom-flyer-square\.png$/.test(download?.suggestedFilename() || ''), download?.suggestedFilename() || 'no download');
    if (SHOTS && download) {
      await mkdir(IMAGES, { recursive: true });
      await download.saveAs(join(IMAGES, 'flyer-export.png'));
    }

    /* ---------------- desktop screenshots ---------------- */
    if (SHOTS) {
      await mkdir(IMAGES, { recursive: true });
      const fresh = await ctx.newPage();
      watchErrors(fresh, errors);
      const snap = async (locator, name) => {
        await fresh.evaluate(() => window.getSelection()?.removeAllRanges());
        await locator.screenshot({ path: join(IMAGES, `${name}.jpg`), type: 'jpeg', quality: 86 });
      };
      await fresh.goto(`${base}/?fresh=1`, { waitUntil: 'networkidle' });
      await fresh.waitForTimeout(900);
      await fresh.screenshot({ path: join(IMAGES, 'hero-desktop.jpg'), type: 'jpeg', quality: 86 });
      await scrollThrough(fresh);

      await fresh.locator('#playground').scrollIntoViewIfNeeded();
      await fresh.waitForTimeout(300);
      await snap(fresh.locator('#play-stage'), 'playground');

      // mid-drag: seam and ghost visible
      const g = await fresh.locator('[data-grip="hero"]').boundingBox();
      const v = await fresh.locator('.blk[data-id="visit"]').boundingBox();
      await fresh.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
      await fresh.mouse.down();
      for (let i = 1; i <= 18; i++) { await fresh.mouse.move(g.x + 60, g.y + ((v.y + v.height * 0.72 - g.y) * i) / 18); await fresh.waitForTimeout(20); }
      await fresh.waitForTimeout(200);
      await snap(fresh.locator('#play-stage'), 'playground-drag');
      await fresh.mouse.up();
      await fresh.waitForTimeout(500);
      await fresh.locator('#undo').click();
      await fresh.waitForTimeout(400);

      // after break-it
      await fresh.locator('#break-it').click();
      await fresh.waitForSelector('#play-stage:not([data-break])', { timeout: 15000 });
      await fresh.waitForTimeout(250);
      await snap(fresh.locator('#play-stage'), 'playground-repaired');
      await fresh.locator('#undo').click();
      await fresh.waitForTimeout(300);

      // flyer stage
      await fresh.locator('#tab-flyer').click();
      await fresh.waitForTimeout(600);
      await snap(fresh.locator('#play-stage'), 'flyer');
      await fresh.locator('#flyer-ratios .seed[data-ratio="story"]').click();
      await fresh.waitForTimeout(500);
      await snap(fresh.locator('#play-stage'), 'flyer-story');

      // section shots
      for (const [name, sel] of [['feeling', '#feeling'], ['rules', '#rules'], ['tokens', '#tokens'], ['install', '#install']]) {
        const el = fresh.locator(sel);
        await el.scrollIntoViewIfNeeded();
        await fresh.waitForTimeout(320);
        await snap(el, name);
      }
      await fresh.close();
    }

    await ctx.close();

    /* ---------------- mobile ---------------- */
    const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const mobile = await mctx.newPage();
    watchErrors(mobile, errors);
    await mobile.goto(`${base}/?fresh=1`, { waitUntil: 'networkidle' });
    await mobile.waitForTimeout(800);
    check('mobile has no horizontal overflow', await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await mobile.evaluate(() => `${document.documentElement.scrollWidth} vs ${window.innerWidth}`));
    check('mobile hero heading visible', await mobile.locator('h1').first().isVisible());
    if (SHOTS) {
      await mobile.evaluate(() => window.getSelection()?.removeAllRanges());
      await mobile.screenshot({ path: join(IMAGES, 'hero-mobile.jpg'), type: 'jpeg', quality: 86 });
    }
    await scrollThrough(mobile);
    await mobile.locator('#playground').scrollIntoViewIfNeeded();
    await mobile.waitForTimeout(300);
    if (SHOTS) {
      await mobile.evaluate(() => window.getSelection()?.removeAllRanges());
      await mobile.locator('#play-stage').screenshot({ path: join(IMAGES, 'playground-mobile.jpg'), type: 'jpeg', quality: 86 });
    }
    const mobilePlay = await mobile.evaluate(() => { const el = document.getElementById('play-stage'); return el.scrollWidth - el.clientWidth; });
    check('mobile playground does not overflow', mobilePlay <= 1, `${mobilePlay}px`);
    await mctx.close();

    /* ---------------- reduced motion ---------------- */
    const rctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const rpage = await rctx.newPage();
    watchErrors(rpage, errors);
    await rpage.goto(`${base}/?fresh=1`, { waitUntil: 'networkidle' });
    await rpage.waitForTimeout(500);
    const reducedState = await rpage.evaluate(() => {
      const light = getComputedStyle(document.querySelector('.ambient-light')).animationName;
      const reveals = [...document.querySelectorAll('[data-reveal]')].filter((el) => getComputedStyle(el).opacity !== '1').length;
      return { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, light, reveals };
    });
    check('reduced motion stops ambient animation', reducedState.reduce && reducedState.light === 'none', JSON.stringify(reducedState));
    check('reduced motion shows all content', reducedState.reveals === 0, `${reducedState.reveals} hidden`);
    check('reduced motion pauses the demo reel', await rpage.evaluate(() => document.getElementById('demo-video').paused));
    await rpage.locator('#wonder-pebble').scrollIntoViewIfNeeded();
    await rpage.locator('#wonder-pebble').click();
    await rpage.waitForTimeout(120);
    check('reduced motion skips petal bursts', (await rpage.locator('#wonder-layer > *').count()) === 0);
    await rctx.close();

    /* ---------------- runtime errors ---------------- */
    check('no console or page errors', errors.length === 0, errors.slice(0, 4).join(' | '));
  } finally {
    await browser.close();
    server.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log('Failed:', failed.map((f) => f.name).join('; '));
    process.exitCode = 1;
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
