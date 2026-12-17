// Bloom showcase page shell: connects the three studios (Spread, Website, Poster),
// routes Undo/Redo/Reset and keyboard shortcuts to the active studio, manages sound
// mute persistence, and wires copy buttons.

import { Sound } from './sound.js';
import { createSpreadStudio } from './spread-editor.js';
import { createSiteStudio } from './site-editor.js';
import { createPosterStudio } from './flyer.js';
import { announce, toast, hideToast } from './ui.js';

const $ = (sel, root = document) => root.querySelector(sel);

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function init() {
  Sound.init();

  const undoBtn = $('#wb-undo');
  const redoBtn = $('#wb-redo');
  const resetBtn = $('#wb-reset');
  const deviceSeg = $('#device-seg');

  let activeMode = 'spread';
  const studios = {};

  function syncHistoryButtons(hist) {
    if (undoBtn) undoBtn.disabled = !hist?.canUndo;
    if (redoBtn) redoBtn.disabled = !hist?.canRedo;
  }

  studios.spread = createSpreadStudio({
    onHistoryChange: (h) => { if (activeMode === 'spread') syncHistoryButtons(h); },
  });
  studios.website = createSiteStudio({
    onHistoryChange: (h) => { if (activeMode === 'website') syncHistoryButtons(h); },
  });
  studios.poster = createPosterStudio({
    onHistoryChange: (h) => { if (activeMode === 'poster') syncHistoryButtons(h); },
  });

  // Workbench tab switching (Spread | Website | Poster)
  const tabs = [...document.querySelectorAll('[data-studio-tab]')];
  const panels = {
    spread: $('#panel-spread'),
    website: $('#panel-website'),
    poster: $('#panel-poster'),
  };
  const tabBar = $('#studio-tabs');

  function activateMode(mode, { quiet = false } = {}) {
    if (!(mode in panels)) return;
    hideToast();
    const prev = studios[activeMode];
    if (prev && activeMode !== mode) prev.onHide?.();

    activeMode = mode;
    if (tabBar) tabBar.dataset.active = mode;

    for (const btn of tabs) {
      const on = btn.dataset.studioTab === mode;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
    }
    for (const [key, panel] of Object.entries(panels)) {
      if (panel) panel.hidden = key !== mode;
    }
    if (deviceSeg) deviceSeg.hidden = mode !== 'website';

    const cur = studios[mode];
    cur?.onShow?.();
    syncHistoryButtons(cur?.getHistory?.());

    if (!quiet) {
      Sound.play('paper');
      announce(`Opened ${mode} studio.`);
    }
  }

  for (const btn of tabs) {
    btn.addEventListener('click', () => activateMode(btn.dataset.studioTab));
    btn.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      ev.preventDefault();
      const idx = tabs.indexOf(btn);
      const next = tabs[(idx + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      activateMode(next.dataset.studioTab);
      next.focus();
    });
  }

  // History and reset buttons route cleanly to the active studio
  if (undoBtn) undoBtn.addEventListener('click', () => studios[activeMode]?.undo?.());
  if (redoBtn) redoBtn.addEventListener('click', () => studios[activeMode]?.redo?.());
  if (resetBtn) resetBtn.addEventListener('click', () => studios[activeMode]?.reset?.());

  // Global Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z shortcut
  window.addEventListener('keydown', (ev) => {
    if (!(ev.metaKey || ev.ctrlKey) || ev.altKey) return;
    if (ev.key.toLowerCase() !== 'z') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    ev.preventDefault();
    if (ev.shiftKey) studios[activeMode]?.redo?.();
    else studios[activeMode]?.undo?.();
  });

  // Sound toggle
  const soundBtn = $('#sound-toggle');
  const soundLabel = $('#sound-label');
  if (soundBtn) {
    const syncSound = () => {
      const on = !Sound.muted;
      soundBtn.setAttribute('aria-pressed', String(on));
      if (soundLabel) soundLabel.textContent = on ? 'Sound on' : 'Sound off';
    };
    syncSound();
    soundBtn.addEventListener('click', () => {
      const muted = Sound.toggle();
      syncSound();
      if (!muted) Sound.play('chime');
      announce(muted ? 'Sound muted.' : 'Sound enabled.');
    });
  }

  // Copy buttons for install commands
  for (const btn of document.querySelectorAll('[data-copy-target]')) {
    btn.addEventListener('click', async () => {
      const el = document.getElementById(btn.dataset.copyTarget);
      if (!el) return;
      const ok = await copyText(el.textContent.trim());
      Sound.play('pick');
      toast(ok ? 'Copied to clipboard.' : 'Select the command to copy.');
    });
  }

  // Pause demo video under reduced motion
  const video = $('#demo-video');
  if (video && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.removeAttribute('autoplay');
    video.pause();
  }

  // Start on Open Spread (the signature continuous-spring showcase)
  activateMode('spread', { quiet: true });

  // Clean inspection handle for automated Playwright verification
  window.__bloom = {
    activateMode,
    getMode: () => activeMode,
    studios,
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
