// Shared status line, toast, and tiny button pulse.

let lineEl = null;
let textEl = null;
let toastEl = null;
let toastTimer = 0;

export function initUI() {
  lineEl = document.getElementById('solver-line');
  textEl = document.getElementById('solver-text');
  toastEl = document.getElementById('toast');
}

export function status(message, { repair = false } = {}) {
  if (!textEl || !lineEl) return;
  textEl.textContent = message;
  lineEl.classList.toggle('repair', Boolean(repair));
  lineEl.classList.remove('pop');
  void lineEl.offsetWidth;
  lineEl.classList.add('pop');
  const stage = document.getElementById('play-stage');
  if (stage) stage.setAttribute('data-status', message);
}

export function toast(message, { ms = 2200 } = {}) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

// A small scale acknowledgement on a control. Skips under reduced motion.
export function pulse(el) {
  if (!el || typeof el.animate !== 'function') return;
  if (document.documentElement.dataset.motion === 'off') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (typeof el.getAnimations === 'function') {
    for (const a of el.getAnimations()) if (a.id === 'bloom-pulse') { try { a.cancel(); } catch { /* gone */ } }
  }
  el.animate(
    [{ scale: '.94' }, { scale: '1.03' }, { scale: '1' }],
    { id: 'bloom-pulse', duration: 320, easing: 'cubic-bezier(.34, 1.36, .64, 1)' },
  );
}
