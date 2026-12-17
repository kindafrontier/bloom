// Bloom palette math: contrast, softening, and the presentation bundle.
// Mirrors references/beauty.md section 6 in plain ES modules so the demo
// and the tests can share one resolver.

export const PAPER = '#fbf6ea';
export const INK = '#33291f';
export const CREAM = '#fffdf6';

export const BOTANICAL = {
  moss: '#6f8a52',
  honey: '#d8a24a',
  terracotta: '#c26a4a',
  morning: '#8fb4c7',
  blossom: '#e3a7ad',
};

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function parseHex(hex) {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().toLowerCase();
  if (!h.startsWith('#')) h = '#' + h;
  if (/^#[0-9a-f]{3}$/.test(h)) h = '#' + h.slice(1).split('').map((c) => c + c).join('');
  if (!/^#[0-9a-f]{6}$/.test(h)) return null;
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

export function toHex(rgb) {
  return '#' + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}

export function normalizeHex(hex) {
  const rgb = parseHex(hex);
  return rgb ? toHex(rgb) : null;
}

export function luminance(hex) {
  const rgb = typeof hex === 'string' ? parseHex(hex) : hex;
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function mixHex(a, b, t) {
  const ra = parseHex(a), rb = parseHex(b);
  if (!ra || !rb) return a;
  return toHex([0, 1, 2].map((i) => ra[i] + (rb[i] - ra[i]) * clamp(t, 0, 1)));
}

export function rgbTriplet(hex) {
  const rgb = parseHex(hex) || [0, 0, 0];
  return rgb.join(' ');
}

function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return toHex([(r + m) * 255, (g + m) * 255, (b + m) * 255]);
}

// Soften neon and cold colors into the warm botanical world.
export function soften(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return { hex: BOTANICAL.moss, changed: false, reason: 'invalid' };
  let [h, s, l] = rgbToHsl(rgb);
  let out = toHex(rgb), changed = false, reason = '';
  if (s > 0.70) {
    s = 0.58;
    changed = true;
    reason = 'neon';
  }
  if (l < 0.33) { l = 0.36; changed = true; reason = reason || 'dark'; }
  if (l > 0.58) { l = 0.54; changed = true; reason = reason || 'pale'; }
  if (changed) out = hslToRgb([h, s, l]);
  return { hex: out, changed, reason };
}

// Darken (or lighten) toward ink/cream until the color reaches `min` against bg.
export function ensureContrast(hex, bg = PAPER, min = 4.5, dark = INK, light = CREAM) {
  const safe = normalizeHex(hex) || BOTANICAL.moss;
  if (contrast(safe, bg) >= min) return safe;
  const darkBase = contrast(dark, bg) >= min ? dark : '#1c140d';
  for (let t = 0.08; t <= 1.001; t += 0.08) {
    const mixed = mixHex(safe, darkBase, t);
    if (contrast(mixed, bg) >= min) return mixed;
  }
  return darkBase;
}

export function resolvePalette(input = BOTANICAL.moss, bg = PAPER) {
  const original = normalizeHex(input) || BOTANICAL.moss;
  const soft = soften(original);
  const accent = soft.hex;
  const accentStrong = ensureContrast(accent, bg, 4.5, INK, CREAM);
  const onAccent = contrast(CREAM, accentStrong) >= contrast(INK, accentStrong) ? CREAM : INK;
  return {
    input: original,
    bg,
    accent,
    accentStrong,
    onAccent,
    accentSoft: mixHex(accent, bg, 0.78),
    accentSofter: mixHex(accent, bg, 0.91),
    ink: ensureContrast(INK, bg, 7, INK, CREAM),
    inkSoft: ensureContrast('#63513f', bg, 4.5, INK, CREAM),
    contrast: contrast(accentStrong, bg),
    softened: soft.changed,
    reason: soft.reason,
  };
}

// Apply a resolved palette to an element's CSS custom properties.
export function applyPalette(el, p) {
  if (!el) return p;
  el.style.setProperty('--accent', p.accent);
  el.style.setProperty('--accent-strong', p.accentStrong);
  el.style.setProperty('--accent-ink', p.accentStrong);
  el.style.setProperty('--on-accent', p.onAccent);
  el.style.setProperty('--accent-soft', p.accentSoft);
  el.style.setProperty('--accent-softer', p.accentSofter);
  return p;
}

// Resolve an ink choice against a surface. White on cream comes back umber.
export function resolveInk(ink, bg = PAPER) {
  const safe = normalizeHex(ink) || INK;
  return ensureContrast(safe, bg, 4.5, INK, CREAM);
}
