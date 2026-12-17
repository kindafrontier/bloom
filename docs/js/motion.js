// Spring physics and landmark FLIP motion utilities.
// True 18-stop critically-damped linear() spring (~3.5% overshoot),
// interruption-safe cancellation, subtle physical motes/glints, and reduced-motion gate.

const SPRING_STOPS = [
  '0', '.124 5%', '.368 10%', '.611 15%', '.8 20%', '.926 25%', '.996 30%',
  '1.027 35%', '1.035 40%', '1.031 45%', '1.022 50%', '1.014 55%', '1.007 60%',
  '1.003 65%', '1 70%', '.999 75%', '.999 90%', '1',
];
export const SPRING_EASE = `linear(${SPRING_STOPS.join(', ')})`;
const SPRING_FALLBACK = 'cubic-bezier(.22, 1.04, .36, 1)';

const MOTE_TONES = ['#c79b52', '#8fa372', '#d7b97c', '#b97856', '#7a9486'];

export function reduced() {
  if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'off') return true;
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function springAnimate(el, keyframes, duration = 290, id = 'bloom-spring') {
  if (!el || reduced() || typeof el.animate !== 'function') return null;
  cancelById(el, id);
  try {
    return el.animate(keyframes, { id, duration, easing: SPRING_EASE });
  } catch {
    try {
      return el.animate(keyframes, { id, duration, easing: SPRING_FALLBACK });
    } catch {
      return null;
    }
  }
}

function cancelById(el, id) {
  if (!el || typeof el.getAnimations !== 'function') return;
  for (const a of el.getAnimations()) {
    if (!id || a.id === id) {
      try { a.cancel(); } catch {}
    }
  }
}

function overlayLayer() {
  let el = document.getElementById('wonder-layer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'wonder-layer';
    el.className = 'wonder-layer';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
  }
  return el;
}

// Snapshot both outer sections and inner landmarks before mutating DOM,
// then FLIP-spring every moved or resized element cleanly.
export function flipMorph(container, sectionSelector, mutate, { landmarkSelector = '[data-morph]', duration = 300 } = {}) {
  const beforeSections = new Map();
  const beforeMarks = new Map();
  if (!reduced()) {
    for (const el of container.querySelectorAll(sectionSelector)) {
      beforeSections.set(el, el.getBoundingClientRect());
    }
    if (landmarkSelector) {
      for (const el of container.querySelectorAll(landmarkSelector)) {
        beforeMarks.set(el, el.getBoundingClientRect());
      }
    }
  }

  const result = mutate();
  if (reduced()) return result;

  for (const el of container.querySelectorAll(sectionSelector)) {
    cancelById(el, 'bloom-flip');
    const prev = beforeSections.get(el);
    if (!prev) {
      springAnimate(el, [
        { opacity: 0, transform: 'translateY(-8px) scale(0.97)', clipPath: 'inset(0 0 16% 0 round 10px)' },
        { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0% 0 round 0px)' },
      ], 290, 'bloom-flip');
      continue;
    }
    const next = el.getBoundingClientRect();
    const dy = prev.top - next.top;
    const dx = prev.left - next.left;
    if (Math.abs(dx) > 0.8 || Math.abs(dy) > 0.8) {
      springAnimate(el, [
        { transform: `translate(${dx}px, ${dy}px)` },
        { transform: 'none' },
      ], duration, 'bloom-flip');
    }
  }

  if (landmarkSelector && beforeMarks.size) {
    for (const el of container.querySelectorAll(landmarkSelector)) {
      const prev = beforeMarks.get(el);
      if (!prev) continue;
      const next = el.getBoundingClientRect();
      if (next.width < 4 || next.height < 4 || prev.width < 4 || prev.height < 4) continue;
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      const rawSx = prev.width / next.width;
      const rawSy = prev.height / next.height;
      const moved = Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5;
      const scaled = Math.abs(rawSx - 1) > 0.03 || Math.abs(rawSy - 1) > 0.03;
      if (!moved && !scaled) continue;
      const sx = Math.max(0.72, Math.min(1.35, rawSx));
      const sy = Math.max(0.72, Math.min(1.35, rawSy));
      cancelById(el, 'bloom-mark');
      springAnimate(el, [
        { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
        { transformOrigin: 'top left', transform: 'none' },
      ], duration, 'bloom-mark');
    }
  }

  return result;
}

export function growIn(el, kind = 'card') {
  if (!el || reduced() || typeof el.animate !== 'function') return null;
  const frames = kind === 'photo'
    ? [{ opacity: 0, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }]
    : [{ opacity: 0, transform: 'translateY(5px) scale(0.96)' }, { opacity: 1, transform: 'none' }];
  return springAnimate(el, frames, kind === 'photo' ? 300 : 230, 'bloom-grow');
}

// Quiet settling motes on a drop or placement. Never loud confetti.
export function motes(x, y, { count = 7, burst = 44 } = {}) {
  if (reduced()) return;
  const host = overlayLayer();
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'wonder-mote';
    const size = 4 + Math.random() * 3.5;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const dist = burst * (0.55 + Math.random() * 0.55);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 14;
    el.style.width = `${size}px`;
    el.style.height = `${size * 0.72}px`;
    el.style.background = MOTE_TONES[i % MOTE_TONES.length];
    host.appendChild(el);
    const anim = el.animate(
      [
        { transform: `translate(${x - size / 2}px, ${y - size / 2}px) scale(0.6)`, opacity: 0.78 },
        { transform: `translate(${x + dx - size / 2}px, ${y + dy - size / 2}px) rotate(${(Math.random() - 0.5) * 70}deg) scale(1)`, opacity: 0 },
      ],
      { duration: 420 + Math.random() * 140, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
    const remove = () => el.remove();
    anim.onfinish = remove;
    anim.oncancel = remove;
  }
}

// Brief brass detent glint.
export function glint(x, y) {
  if (reduced()) return;
  const host = overlayLayer();
  const el = document.createElement('span');
  el.className = 'wonder-glint';
  host.appendChild(el);
  const anim = el.animate(
    [
      { transform: `translate(${x - 5}px, ${y - 5}px) scale(0.35)`, opacity: 0.9 },
      { transform: `translate(${x - 5}px, ${y - 5}px) scale(2.4)`, opacity: 0 },
    ],
    { duration: 360, easing: 'cubic-bezier(.22, 1, .36, 1)' },
  );
  const remove = () => el.remove();
  anim.onfinish = remove;
  anim.oncancel = remove;
}
