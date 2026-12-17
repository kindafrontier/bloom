// Pure color, contrast, chroma-softening, and adaptive scrim solver.
// Shared identically by the Website studio, Poster studio, and PNG exporter.

export const PAPER = '#fdfaf3';
export const INK = '#241e18';

export const PALETTES = {
  moss: '#4e6638',
  brass: '#9a6d28',
  terracotta: '#a65037',
  slate: '#3c5a72',
  plum: '#75445a',
};

export function normalizeHex(raw) {
  if (typeof raw !== 'string') return null;
  let s = raw.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  return '#' + s.toLowerCase();
}

export function hexToRgb(hex) {
  const n = normalizeHex(hex);
  if (!n) return [36, 30, 24];
  const v = parseInt(n.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function rgbToHex([r, g, b]) {
  const clamp = (x) => Math.max(0, Math.min(255, Math.round(x)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h * 360, s * 100, l * 100];
}

export function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360 / 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(hue(h + 1 / 3) * 255), Math.round(hue(h) * 255), Math.round(hue(h - 1 / 3) * 255)];
}

export function mix(aHex, bHex, t) {
  const a = hexToRgb(aHex), b = hexToRgb(bHex);
  return rgbToHex([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]);
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(aHex, bHex) {
  const l1 = luminance(aHex), l2 = luminance(bHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Soften harsh neon or overly saturated colors into an editorial material range.
export function softenColor(hex) {
  const norm = normalizeHex(hex) || PALETTES.moss;
  const [h, s, l] = rgbToHsl(hexToRgb(norm));
  const maxSat = 46;
  const clampedL = Math.max(24, Math.min(54, l));
  const softened = s > maxSat + 2 || l > 60 || l < 20;
  const out = rgbToHex(hslToRgb([h, Math.min(s, maxSat), clampedL]));
  return { hex: out, softened };
}

export function ensureContrast(fgHex, bgHex, minRatio = 4.5) {
  let fg = normalizeHex(fgHex) || INK;
  const bg = normalizeHex(bgHex) || PAPER;
  if (contrast(fg, bg) >= minRatio) return fg;
  const target = luminance(bg) > 0.35 ? INK : '#fdfaf3';
  let lo = 0, hi = 1, best = target;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const candidate = mix(fg, target, mid);
    if (contrast(candidate, bg) >= minRatio) { best = candidate; hi = mid; }
    else lo = mid;
  }
  return best;
}

export function resolvePalette(rawHex, surface = PAPER) {
  const { hex: base, softened } = softenColor(rawHex);
  const accentStrong = ensureContrast(base, surface, 4.6);
  const onAccent = contrast('#fdfaf3', accentStrong) >= 4.5 ? '#fdfaf3' : INK;
  const accentSoft = mix(accentStrong, surface, 0.84);
  const accentSofter = mix(accentStrong, surface, 0.93);
  const shadow = mix(INK, accentStrong, 0.14);
  const shadowRgb = hexToRgb(shadow).join(' ');
  return {
    accent: base,
    accentStrong,
    onAccent,
    accentSoft,
    accentSofter,
    shadowRgb,
    contrast: contrast(accentStrong, surface),
    softened,
  };
}

export function applyPalette(el, pal) {
  if (!el || !pal) return;
  el.style.setProperty('--site-accent', pal.accent);
  el.style.setProperty('--site-accent-strong', pal.accentStrong);
  el.style.setProperty('--site-on-accent', pal.onAccent);
  el.style.setProperty('--site-accent-soft', pal.accentSoft);
  el.style.setProperty('--site-accent-softer', pal.accentSofter);
  el.style.setProperty('--site-shadow-rgb', pal.shadowRgb);
}

export function resolveInk(rawInk, surface = PAPER) {
  const norm = normalizeHex(rawInk) || INK;
  if (contrast(norm, surface) >= 7.0) return { ink: norm, repaired: false };
  return { ink: ensureContrast(norm, surface, 8.5), repaired: true };
}
