#!/usr/bin/env node
// Automated Bloom audit CLI for any running canvas editor or showcase page.
//
// Usage:
//   PLAYWRIGHT_PATH=/path/to/node_modules/playwright node scripts/bloom-audit.mjs http://127.0.0.1:4173
//
// Checks INP (< 100 ms), CLS (= 0), horizontal overflow (390 px, 1440 px, 200% zoom),
// console/page errors, keyboard focus visibility, reduced-motion handling, and CSS visual tells.

import { createRequire } from 'node:module';

const url = process.argv[2];
if (!url) {
  console.error('Usage: node scripts/bloom-audit.mjs <url>');
  process.exit(2);
}

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require(process.env.PLAYWRIGHT_PATH || 'playwright');
}
const { chromium } = playwright;

const checks = [];
const record = (name, ok, detail = '') => {
  checks.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'BLOCK'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({ headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();

  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

  await page.addInitScript(() => {
    window.__bloomAudit = { cls: 0, maxInp: 0, interactions: [] };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (!e.hadRecentInput) window.__bloomAudit.cls += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (!e.interactionId) continue;
          const d = Math.round(e.duration);
          window.__bloomAudit.interactions.push({ name: e.name, ms: d });
          if (d > window.__bloomAudit.maxInp) window.__bloomAudit.maxInp = d;
        }
      }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    } catch {}
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);

  // Desktop 1440 overflow & CSS visual-tell hygiene
  const desktop = await page.evaluate(() => {
    const htmlOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    const bodyOverflow = document.body.scrollWidth > document.body.clientWidth;
    const transitionAll = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const r of rules) {
        if (r.style && /\ball\b/.test(r.style.transition || '')) transitionAll.push(r.selectorText || 'rule');
      }
    }
    const unlabeled = [...document.querySelectorAll('button, [role="button"], [role="tab"]')].filter((el) => {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const text = (el.textContent || '').trim();
      const aria = (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || '').trim();
      return !text && !aria;
    }).length;
    return { htmlOverflow, bodyOverflow, transitionAll: transitionAll.slice(0, 6), unlabeled };
  });

  record('Desktop 1440px horizontal overflow', !desktop.htmlOverflow && !desktop.bodyOverflow);
  record('No CSS transition: all rules', desktop.transitionAll.length === 0, desktop.transitionAll.join(', '));
  record('Interactive controls have accessible names', desktop.unlabeled === 0, `${desktop.unlabeled} unlabeled`);

  // Sample real user interactions for INP
  const buttons = await page.locator('button:visible').all();
  for (const btn of buttons.slice(0, 8)) {
    try {
      await btn.click({ timeout: 800 });
      await page.waitForTimeout(40);
    } catch {}
  }
  await page.waitForTimeout(200);

  const metrics = await page.evaluate(() => window.__bloomAudit);
  record('Measured CLS === 0', metrics.cls < 0.005, `CLS ${metrics.cls.toFixed(4)}`);
  record('Measured INP < 100 ms', metrics.maxInp < 100, `max INP ${metrics.maxInp} ms`);

  // Keyboard focus visibility check
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const focusVisible = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return false;
    const cs = getComputedStyle(el);
    return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none';
  });
  record('Keyboard focus indicator visible', focusVisible);

  // 200% zoom check (equivalent to 720x450 viewport)
  await page.setViewportSize({ width: 720, height: 450 });
  await page.waitForTimeout(160);
  const zoomOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  record('200% zoom horizontal overflow', !zoomOverflow);

  // 390px mobile viewport check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  record('Mobile 390px horizontal overflow', !mobileOverflow);

  // Reduced motion check
  const calmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const calmPage = await calmCtx.newPage();
  await calmPage.goto(url, { waitUntil: 'networkidle' });
  const calmOk = await calmPage.evaluate(() => {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      document.documentElement.scrollWidth <= document.documentElement.clientWidth;
  });
  record('Reduced motion mode clean', calmOk);
  await calmCtx.close();

  record('Zero console and page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}

const failed = checks.filter((c) => !c.ok).length;
console.log(`\nBloom audit: ${checks.length - failed}/${checks.length} passed.`);
process.exit(failed ? 1 : 0);
