// Page shell: sound toggle, living vignettes, tabs, proof strip, and small gifts.

import { resolvePalette, applyPalette, BOTANICAL, PAPER } from './palette.js';
import { Sound } from './sound.js';
import { motes, revealAll, growIn, petals, glint, reduced, sleep } from './motion.js';
import { initUI, status, toast, pulse } from './ui.js';
import { initSiteEditor } from './site-editor.js';
import { initFlyer } from './flyer.js';

const $ = (sel) => document.querySelector(sel);

function syncSoundButton() {
  const btn = $('#sound-toggle');
  const label = $('#sound-label');
  if (!btn || !label) return;
  const on = !Sound.muted;
  btn.setAttribute('aria-pressed', String(on));
  label.textContent = on ? 'Sound on' : 'Sound muted';
  btn.title = on ? 'Mute sound' : 'Turn sound on';
}

async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through to the selection path */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

function wireSound() {
  Sound.init();
  syncSoundButton();
  const btn = $('#sound-toggle');
  if (btn) {
    btn.addEventListener('click', () => {
      Sound.toggle();
      syncSoundButton();
      pulse(btn);
      if (!Sound.muted) Sound.play('detent');
    });
  }
  const grid = $('#sound-grid');
  if (grid) {
    grid.addEventListener('click', (ev) => {
      const b = ev.target.closest('.sound-btn');
      if (!b) return;
      if (Sound.muted) { Sound.setMuted(false); syncSoundButton(); }
      const name = b.dataset.sound;
      Sound.play(name);
      pulse(b);
      const r = b.getBoundingClientRect();
      glint(r.left + r.width / 2, r.top + r.height / 2);
      if (name === 'publish') petals(r.left + r.width / 2, r.top, { count: 8, burst: 52 });
    });
  }
}

function wireTabs(flyer) {
  const tabs = [$('#tab-site'), $('#tab-flyer')];
  const panels = [$('#panel-site'), $('#panel-flyer')];
  const deviceSeg = $('#device-seg');
  let current = 'site';

  const select = (name) => {
    if (name === current) return;
    current = name;
    tabs.forEach((t, i) => {
      const on = (i === 0) === (name === 'site');
      if (!t) return;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
    });
    panels.forEach((p, i) => {
      const on = (i === 0) === (name === 'site');
      if (p) p.hidden = !on;
    });
    if (deviceSeg) deviceSeg.hidden = name !== 'site';
    Sound.play('paper');
    if (name === 'flyer') {
      if (flyer) flyer.show();
      status('Flyer size, palette, and focal point. One design, every size.');
    } else {
      status('Website canvas. Drag a grip, edit a word, or drop the photo.');
    }
  };

  tabs.forEach((t, i) => { if (t) t.addEventListener('click', () => select(i === 0 ? 'site' : 'flyer')); });
  // Arrow keys move between tabs.
  tabs.forEach((t, i) => {
    if (!t) return;
    t.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      const next = tabs[1 - i];
      next.focus();
      select(i === 0 ? 'flyer' : 'site');
    });
  });
}

function wireFeeling() {
  const press = $('#press-pebble');
  const ring = $('#press-ring');
  if (press) {
    press.addEventListener('click', () => {
      if (ring) { ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go'); }
      if (Sound.muted) { Sound.setMuted(false); syncSoundButton(); }
      Sound.play('pickup');
      pulse(press);
    });
  }
  const wonder = $('#wonder-pebble');
  if (wonder) {
    wonder.addEventListener('click', () => {
      const r = wonder.getBoundingClientRect();
      petals(r.left + r.width / 2, r.top + 4, { count: 10, burst: 66 });
      setTimeout(() => glint(r.left + r.width / 2, r.top + 4), 90);
      if (Sound.muted) { Sound.setMuted(false); syncSoundButton(); }
      Sound.play('petal');
      pulse(wonder);
    });
  }

  const card = $('#color-demo-card');
  if (card) {
    const seq = [BOTANICAL.moss, BOTANICAL.honey, BOTANICAL.terracotta, BOTANICAL.morning, BOTANICAL.blossom];
    let i = 0;
    const apply = () => {
      const p = resolvePalette(seq[i % seq.length], PAPER);
      card.style.setProperty('--demo-accent', p.accent);
      card.style.setProperty('--demo-soft', p.accentSoft);
      card.style.setProperty('--demo-strong', p.accentStrong);
      card.style.setProperty('--demo-on', p.onAccent);
      i += 1;
    };
    apply();
    let visible = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = Boolean(entries[0] && entries[0].isIntersecting); }).observe(card);
    } else visible = true;
    setInterval(() => {
      if (!visible || reduced() || document.hidden) return;
      apply();
    }, 2600);
  }
}

function wireCopy() {
  const installBtn = $('#copy-install');
  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      const code = $('#install-code');
      const ok = await copyText(code ? code.textContent.trim() : '');
      pulse(installBtn);
      toast(ok ? 'Install commands copied' : 'Select the commands and copy them.');
    });
  }
  document.querySelectorAll('.prompt-chip').forEach((chip) => {
    chip.addEventListener('click', async () => {
      const ok = await copyText(chip.dataset.copy || chip.textContent);
      pulse(chip);
      const r = chip.getBoundingClientRect();
      glint(r.left + 22, r.top + r.height / 2);
      toast(ok ? 'Prompt copied' : 'Select the prompt and copy it.');
    });
  });
  document.querySelectorAll('.swatch-row-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const hex = btn.dataset.swatch || '';
      const name = btn.dataset.swatchName || '';
      const ok = await copyText(hex);
      pulse(btn);
      const r = btn.getBoundingClientRect();
      glint(r.left + 20, r.top + r.height / 2);
      toast(ok ? `Copied ${name} ${hex}` : `${name} ${hex}`);
    });
  });
}

function wireMotionToggle() {
  const btn = $('#motion-toggle');
  const html = document.documentElement;
  if (!btn) return;
  const sync = () => {
    const off = html.dataset.motion === 'off';
    btn.setAttribute('aria-pressed', String(!off));
    btn.textContent = off ? 'Motion off' : 'Motion on';
  };
  sync();
  btn.addEventListener('click', () => {
    if (html.dataset.motion === 'off') {
      delete html.dataset.motion;
      sync();
      status('Motion on. Growth, ambient life, and wonders are back.');
      if (!Sound.muted) Sound.play('detent');
    } else {
      html.dataset.motion = 'off';
      sync();
      status('Motion off. Transforms rest and the warm light stays.');
      if (!Sound.muted) Sound.play('paper');
    }
    pulse(btn);
  });
}

function wireProof() {
  const inpEl = $('#proof-inp');
  const clsEl = $('#proof-cls');
  let maxInp = 0;
  let seen = false;
  let gestured = false;
  const paintInp = () => {
    if (!inpEl) return;
    if (seen) inpEl.textContent = `${Math.round(maxInp)} ms`;
    else if (gestured) inpEl.textContent = '< 16 ms';
  };
  const gesture = () => { gestured = true; paintInp(); };
  window.addEventListener('pointerdown', gesture, { capture: true, passive: true });
  window.addEventListener('keydown', gesture, { capture: true, passive: true });
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        const d = e.duration || 0;
        if (d > maxInp) { maxInp = d; seen = true; }
      }
      paintInp();
    }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
  } catch { if (inpEl) inpEl.textContent = 'n/a'; }
  // Shell stability: layout shifts caused by editing content inside the two
  // canvases are intentional and excluded, the same way Chrome excludes shifts
  // within 500 ms of an input.
  let cls = 0;
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.hadRecentInput) continue;
        const insideCanvas = (e.sources || []).some((src) => src.node && src.node.closest && src.node.closest('#site, #flyer'));
        if (insideCanvas) continue;
        cls += e.value;
      }
      if (clsEl) clsEl.textContent = cls.toFixed(2);
    }).observe({ type: 'layout-shift', buffered: true });
  } catch { if (clsEl) clsEl.textContent = 'n/a'; }
}

function wireDemo() {
  const video = $('#demo-video');
  if (!video) return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = { visible: true, userPaused: false, programmatic: false };
  const pauseUs = () => { if (!video.paused) { state.programmatic = true; video.pause(); } };
  const playUs = () => {
    if (!video.paused) return;
    state.programmatic = true;
    const p = video.play();
    if (p && p.catch) p.catch(() => { state.programmatic = false; });
  };
  video.addEventListener('pause', () => {
    if (state.programmatic) { state.programmatic = false; return; }
    if (!mq.matches) state.userPaused = true;
  });
  video.addEventListener('play', () => {
    if (state.programmatic) { state.programmatic = false; return; }
    state.userPaused = false;
  });
  if (mq.matches) {
    video.removeAttribute('autoplay');
    video.controls = true;
    pauseUs();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      state.visible = Boolean(entries[0] && entries[0].isIntersecting);
      if (!state.visible) pauseUs();
      else if (!mq.matches && !state.userPaused) playUs();
    }, { threshold: 0.12 }).observe(video);
  }
  const onMotionPref = () => {
    if (mq.matches) { video.removeAttribute('autoplay'); pauseUs(); }
    else if (state.visible && !state.userPaused) playUs();
  };
  if (mq.addEventListener) mq.addEventListener('change', onMotionPref);
}

function wireFirefly() {
  let timer = 0;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(fly, 15000); };
  const fly = () => {
    schedule();
    if (reduced() || document.hidden) return;
    const host = $('#wonder-layer');
    if (!host) return;
    const el = document.createElement('span');
    el.className = 'wonder-petal';
    el.style.cssText = 'width:7px;height:7px;border-radius:50%;background:radial-gradient(circle,#fff7dd 0%,#ffd98a 50%,rgba(255,217,138,0) 72%);box-shadow:0 0 12px 4px rgba(255,217,138,.5)';
    host.appendChild(el);
    const W = window.innerWidth, H = window.innerHeight;
    const y0 = H * (0.34 + Math.random() * 0.36);
    const anim = el.animate([
      { transform: `translate(-20px, ${y0}px)`, opacity: 0 },
      { transform: `translate(${W * 0.25}px, ${y0 - 54}px)`, opacity: 0.9, offset: 0.25 },
      { transform: `translate(${W * 0.5}px, ${y0 + 26}px)`, opacity: 0.5, offset: 0.5 },
      { transform: `translate(${W * 0.75}px, ${y0 - 40}px)`, opacity: 0.9, offset: 0.75 },
      { transform: `translate(${W + 20}px, ${y0 - 8}px)`, opacity: 0 },
    ], { duration: 6200, easing: 'ease-in-out' });
    const drop = () => el.remove();
    anim.onfinish = drop;
    anim.oncancel = drop;
  };
  ['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, schedule, { capture: true, passive: true }));
  schedule();
}

function wireHero() {
  document.querySelectorAll('[data-hero-grow]').forEach((el, i) => {
    growIn(el, 'card', { delay: 160 + i * 110 });
  });
}

function init() {
  applyPalette(document.documentElement, resolvePalette(BOTANICAL.moss, PAPER));
  initUI();
  wireSound();
  wireDemo();
  wireFeeling();
  wireCopy();
  wireMotionToggle();
  wireProof();
  wireFirefly();

  const site = initSiteEditor();
  const flyer = initFlyer();
  wireTabs(flyer);
  wireHero();

  revealAll(document);

  // Ambient motes: one slow layer for the page, one small canvas per vignette.
  motes($('#ambient-motes'), { count: 26, maxR: 2.7, speed: 0.015, alpha: [0.12, 0.36] });
  document.querySelectorAll('canvas[data-motes]').forEach((c) => {
    motes(c, { count: Number(c.dataset.motes) || 14, maxR: 3.0, speed: 0.024, alpha: [0.35, 0.78] });
  });

  // Expose a tiny handle for the demo tests to read state. Harmless in production.
  window.__bloom = { site, flyer, sound: Sound };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
