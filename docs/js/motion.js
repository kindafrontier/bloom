// Living motion: reduced-motion gate, grow-in, FLIP, petals, glints, leaves, and motes.

const petalColors = ['#e3a7ad', '#a9b88a', '#d8a24a', '#f0c4c6', '#c5d2a8', '#e8b48b'];

export function reduced() {
  if (document.documentElement.dataset.motion === 'off') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function layer() {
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

// Cancel only our own animations so unrelated transitions keep working.
function cancelMine(el, id) {
  if (!el || typeof el.getAnimations !== 'function') return;
  for (const a of el.getAnimations()) {
    if (a.id === id) { try { a.cancel(); } catch { /* already gone */ } }
  }
}

export function growIn(el, kind = 'card', { delay = 0 } = {}) {
  if (!el || reduced() || typeof el.animate !== 'function') return null;
  // Animate the individual translate and scale properties so any base
  // transform (a hand-placed rotation, for example) stays intact.
  const frames = {
    card: [
      { opacity: 0, translate: '0 6px', scale: '.92' },
      { opacity: 1, translate: '0 0', scale: '1' },
    ],
    section: [
      { opacity: 0, translate: '0 -8px', scale: '.965' },
      { opacity: 1, translate: '0 0', scale: '1' },
    ],
    photo: [
      { opacity: 0, scale: '1.04', filter: 'saturate(.6)' },
      { opacity: 1, scale: '1', filter: 'none' },
    ],
    pop: [
      { opacity: 0, scale: '.8' },
      { opacity: 1, scale: '1' },
    ],
  }[kind] || null;
  if (!frames) return null;
  cancelMine(el, 'bloom-grow');
  return el.animate(frames, {
    id: 'bloom-grow',
    duration: kind === 'photo' ? 320 : 220,
    delay,
    easing: 'cubic-bezier(.34, 1.36, .64, 1)',
    fill: 'backwards',
  });
}

// FLIP: measure, mutate, animate from the old visual rect to the new one.
export function flip(container, selector, mutate, { duration = 300 } = {}) {
  const els = [...container.querySelectorAll(selector)];
  const before = new Map(els.map((el) => [el, el.getBoundingClientRect()]));
  const result = mutate();
  if (reduced()) return result;
  for (const el of els) {
    if (!el.isConnected) continue;
    const a = before.get(el);
    const b = el.getBoundingClientRect();
    if (!a || (a.width === 0 && a.height === 0)) continue;
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
    cancelMine(el, 'bloom-flip');
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
      { id: 'bloom-flip', duration, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
  }
  return result;
}

export function petals(x, y, { count = 9, spread = 1, burst = 60 } = {}) {
  if (reduced()) return;
  const host = layer();
  const n = Math.round(count * spread);
  for (let i = 0; i < n; i++) {
    const el = document.createElement('span');
    el.className = 'wonder-petal';
    const size = 6 + Math.random() * 5;
    const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
    const dist = burst * (0.55 + Math.random() * 0.65);
    const dx = Math.cos(angle) * dist * 1.15;
    const dy = Math.sin(angle) * dist * 0.8 - 26;
    const rot = (Math.random() - 0.5) * 110;
    el.style.width = `${size}px`;
    el.style.height = `${size * 0.68}px`;
    el.style.background = petalColors[i % petalColors.length];
    host.appendChild(el);
    const x0 = x - size / 2, y0 = y - size * 0.34;
    const anim = el.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) rotate(0deg) scale(.55)`, opacity: 0.9 },
        { transform: `translate(${x0 + dx}px, ${y0 + dy}px) rotate(${rot}deg) scale(1)`, opacity: 0 },
      ],
      { duration: 520 + Math.random() * 220, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
    const drop = () => el.remove();
    anim.onfinish = drop;
    anim.oncancel = drop;
  }
}

export function glint(x, y) {
  if (reduced()) return;
  const host = layer();
  const el = document.createElement('span');
  el.className = 'wonder-glint';
  host.appendChild(el);
  const anim = el.animate(
    [
      { transform: `translate(${x - 5}px, ${y - 5}px) scale(.3)`, opacity: 0.95 },
      { transform: `translate(${x - 5}px, ${y - 5}px) scale(2.6)`, opacity: 0 },
    ],
    { duration: 440, easing: 'cubic-bezier(.22, 1, .36, 1)' },
  );
  const drop = () => el.remove();
  anim.onfinish = drop;
  anim.oncancel = drop;
}

export function leaf(x, y) {
  if (reduced()) return;
  const host = layer();
  const el = document.createElement('span');
  el.className = 'wonder-leaf';
  host.appendChild(el);
  const drift = (Math.random() > 0.5 ? 1 : -1) * (40 + Math.random() * 30);
  const anim = el.animate(
    [
      { transform: `translate(${x - 7}px, ${y - 4}px) rotate(0deg)`, opacity: 0.85 },
      { transform: `translate(${x - 7 + drift * 0.4}px, ${y + 46}px) rotate(70deg)`, opacity: 0.8, offset: 0.45 },
      { transform: `translate(${x - 7 + drift}px, ${y + 150}px) rotate(170deg)`, opacity: 0 },
    ],
    { duration: 760, easing: 'cubic-bezier(.3, .1, .5, 1)' },
  );
  const drop = () => el.remove();
  anim.onfinish = drop;
  anim.oncancel = drop;
}

// Ambient light motes on a canvas, DPR-capped, paused when hidden or offscreen.
export function motes(canvas, { count = 24, maxR = 2.4, speed = 0.016, alpha = [0.14, 0.42] } = {}) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  let w = 0, h = 0, dpr = 1;
  let visible = true;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(rect.width));
    h = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const parts = Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.8 + Math.random() * maxR,
    vy: 0.5 + Math.random() * 1.4,
    sway: 6 + Math.random() * 12,
    phase: Math.random() * Math.PI * 2,
    a: alpha[0] + Math.random() * (alpha[1] - alpha[0]),
    gold: Math.random() > 0.45,
  }));

  let last = performance.now();
  let raf = 0;

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(48, now - last);
    last = now;
    if (!visible || document.hidden) return;
    if (reduced()) { ctx.clearRect(0, 0, w, h); return; }
    ctx.clearRect(0, 0, w, h);
    const t = now / 1000;
    for (const p of parts) {
      p.y -= (p.vy * speed * dt) / Math.max(1, h) * 16;
      if (p.y < -0.04) { p.y = 1.04; p.x = Math.random(); }
      const px = p.x * w + Math.sin(t * 0.32 + p.phase) * p.sway;
      const py = p.y * h;
      const twinkle = 0.72 + 0.28 * Math.sin(t * 0.7 + p.phase);
      ctx.beginPath();
      ctx.fillStyle = p.gold ? `rgba(222, 176, 92, ${p.a * twinkle})` : `rgba(255, 243, 214, ${p.a * twinkle * 1.15})`;
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  window.addEventListener('resize', resize);

  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => { visible = entries[0]?.isIntersecting ?? true; });
    io.observe(canvas);
  }
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener('resize', resize);
    if (io) io.disconnect();
  };
}

// Reveal-on-scroll with sibling stagger.
export function revealAll(root = document) {
  const els = [...root.querySelectorAll('[data-reveal]')];
  for (const el of els) {
    const sibs = el.parentElement ? [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal')) : [el];
    const i = Math.max(0, sibs.indexOf(el));
    el.style.setProperty('--i', String(Math.min(i, 8)));
  }
  if (reduced() || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('shown'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('shown');
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
  els.forEach((el) => io.observe(el));
}
