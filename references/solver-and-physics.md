# Bloom Solver and Physics Blueprints

Battle-tested TypeScript patterns behind a fluid, impossible-to-break canvas editor. Adapt these shapes to your host codebase; keep pure solver functions completely free of DOM calls so they unit-test directly in Node.

## 1. Unified Pointer Gesture Controller

One `AbortController`-backed controller owns every drag, resize, seam slide, and scrub across the editor.

```ts
export type DragHandlers = {
  threshold: number; // 3 px for mouse, 8 px for touch
  onStart?(down: PointerEvent): void;
  onMove(ev: PointerEvent): void;
  onFinish(commit: boolean): void;
};

export function watchDrag(down: PointerEvent, handlers: DragHandlers): () => void {
  const abort = new AbortController();
  const { signal } = abort;
  const { clientX, clientY, pointerId } = down;
  let active = false;

  const end = (commit: boolean) => {
    if (signal.aborted) return;
    abort.abort();
    if (active) handlers.onFinish(commit);
    active = false;
  };

  window.addEventListener("pointermove", (ev) => {
    if (ev.pointerId !== pointerId) return;
    if (!active) {
      if (Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < handlers.threshold) return;
      active = true;
      window.getSelection()?.removeAllRanges();
      handlers.onStart?.(down);
    }
    ev.preventDefault();
    handlers.onMove(ev);
  }, { passive: false, signal });

  window.addEventListener("pointerdown", (ev) => {
    if (ev.pointerId !== pointerId) end(false); // second touch cancels cleanly
  }, { signal });
  window.addEventListener("pointerup", (ev) => { if (ev.pointerId === pointerId) end(true); }, { signal });
  window.addEventListener("pointercancel", () => end(false), { signal });
  window.addEventListener("blur", () => end(false), { signal });
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") { ev.preventDefault(); end(false); }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "z") { ev.preventDefault(); end(false); }
  }, { capture: true, signal });

  return () => end(false);
}
```

## 2. Pure Split-Tree Layout and Seam Solver

For multi-pane spreads, documents, and responsive workspaces, model layout as a normalized split tree (`Split | Zone`) rather than raw pixel boxes. Dragging a seam resizes adjacent panes smoothly, dragging past the shut threshold collapses cleanly, and `isLastRequired` protects core content from accidental erasure.

```ts
export type Zone = { id: string; kind: "primary" | "notes" | "media" | "empty"; weight?: number };
export type Split = { id: string; kind: "split"; dir: "row" | "col"; kids: Node[]; sizes: number[] };
export type Node = Zone | Split;

export function moveSeam(
  split: Split,
  seamIndex: number,
  deltaFrac: number,
  opts: { minFrac?: number; shutFrac?: number; canClose: (node: Node) => boolean },
): { node: Node; closedId: string | null } {
  const minFrac = opts.minFrac ?? 0.16;
  const shutFrac = opts.shutFrac ?? 0.08;
  const sizes = [...split.sizes];
  const pair = sizes[seamIndex] + sizes[seamIndex + 1];
  let a = sizes[seamIndex] + deltaFrac;
  let b = pair - a;

  if (a < shutFrac && opts.canClose(split.kids[seamIndex])) {
    const kids = split.kids.filter((_, i) => i !== seamIndex);
    const nextSizes = sizes.filter((_, i) => i !== seamIndex);
    nextSizes[seamIndex] += sizes[seamIndex];
    return { node: kids.length === 1 ? kids[0] : { ...split, kids, sizes: normalize(nextSizes) }, closedId: split.kids[seamIndex].id };
  }
  if (b < shutFrac && opts.canClose(split.kids[seamIndex + 1])) {
    const kids = split.kids.filter((_, i) => i !== seamIndex + 1);
    const nextSizes = sizes.filter((_, i) => i !== seamIndex + 1);
    nextSizes[seamIndex] += sizes[seamIndex + 1];
    return { node: kids.length === 1 ? kids[0] : { ...split, kids, sizes: normalize(nextSizes) }, closedId: split.kids[seamIndex + 1].id };
  }

  a = Math.max(minFrac, Math.min(pair - minFrac, a));
  b = pair - a;
  sizes[seamIndex] = a;
  sizes[seamIndex + 1] = b;
  return { node: { ...split, sizes: normalize(sizes) }, closedId: null };
}

function normalize(xs: number[]): number[] {
  const sum = xs.reduce((a, b) => a + b, 0) || 1;
  return xs.map((x) => x / sum);
}
```

## 3. Hooke's Law Continuous Spring Engine (Canvas Reflow)

When dragging a margin, column seam, or floating plate over live typeset content, compute target positions on every pointer move and integrate every word or block with a dt-clamped damped spring. Interruption is inherently seamless because velocity and current position persist continuously.

```ts
export type SpringItem = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; a: number; ta: number };

const STIFF = 210; // responsive, lively glide
const DAMP = 25;   // critically damped settle (< 2% overshoot)

export function stepSprings(items: Iterable<SpringItem>, dtSeconds: number, reducedMotion: boolean): boolean {
  const dt = Math.min(0.032, Math.max(0.001, dtSeconds));
  let moving = false;

  for (const s of items) {
    if (reducedMotion) {
      s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0; s.a = s.ta;
      continue;
    }
    const ax = (s.tx - s.x) * STIFF - s.vx * DAMP;
    const ay = (s.ty - s.y) * STIFF - s.vy * DAMP;
    s.vx += ax * dt;
    s.vy += ay * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.a += (s.ta - s.a) * Math.min(1, dt * 14);

    if (
      Math.abs(s.tx - s.x) > 0.15 || Math.abs(s.ty - s.y) > 0.15 ||
      Math.abs(s.vx) > 0.4 || Math.abs(s.vy) > 0.4 || Math.abs(s.ta - s.a) > 0.01
    ) {
      moving = true;
    } else {
      s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0; s.a = s.ta;
    }
  }
  return moving;
}
```

## 4. Critically-Damped 18-Stop `linear(...)` Landmark FLIP

For DOM editors (website builders, section canvases, template switchers), snapshot both outer sections and inner landmarks (hero photo, headline column, figures) right before the DOM mutation, cancel any in-flight animations, and animate with a true spring curve (~3.5% overshoot).

```ts
const SPRING_STOPS = [
  "0", ".124 5%", ".368 10%", ".611 15%", ".8 20%", ".926 25%", ".996 30%",
  "1.027 35%", "1.035 40%", "1.031 45%", "1.022 50%", "1.014 55%", "1.007 60%",
  "1.003 65%", "1 70%", ".999 75%", ".999 90%", "1",
];
export const SPRING_EASE = `linear(${SPRING_STOPS.join(", ")})`;
const SPRING_FALLBACK = "cubic-bezier(.22, 1.04, .36, 1)";

export function springAnimate(el: HTMLElement, frames: Keyframe[], duration = 290): Animation | null {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !el.animate) return null;
  try { return el.animate(frames, { duration, easing: SPRING_EASE }); }
  catch { return el.animate(frames, { duration, easing: SPRING_FALLBACK }); }
}

export function flipMorph(root: HTMLElement, selectors: string, mutate: () => void, duration = 300): void {
  const before = new Map<HTMLElement, DOMRect>();
  for (const el of root.querySelectorAll<HTMLElement>(selectors)) {
    before.set(el, el.getBoundingClientRect());
  }
  mutate();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  for (const el of root.querySelectorAll<HTMLElement>(selectors)) {
    el.getAnimations().forEach((a) => a.cancel());
    const prev = before.get(el);
    if (!prev) {
      springAnimate(el, [
        { opacity: 0, transform: "translateY(-8px) scale(0.965)", clipPath: "inset(0 0 18% 0 round 12px)" },
        { opacity: 1, transform: "none", clipPath: "inset(0 0 0% 0 round 0px)" },
      ], 290);
      continue;
    }
    const next = el.getBoundingClientRect();
    if (next.width < 4 || next.height < 4) continue;
    const dx = prev.left - next.left;
    const dy = prev.top - next.top;
    const sx = Math.max(0.7, Math.min(1.35, prev.width / next.width));
    const sy = Math.max(0.7, Math.min(1.35, prev.height / next.height));
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.03 && Math.abs(sy - 1) < 0.03) continue;
    springAnimate(el, [
      { transformOrigin: "top left", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transformOrigin: "top left", transform: "none" },
    ], duration);
  }
}
```

## 5. Multi-Axis Magnetic Snap and Taste-Offset Bands

Snap to artboard margins, center lines, and sibling edges within a screen-pixel tolerance converted to normalized units, then clamp back into legal bounds. Preserve taste offsets whenever the container band changes.

```ts
export function snapAxis(
  valuePct: number,
  siblingsPct: number[],
  targetsPct = [6.5, 50, 93.5],
  tolerancePct = 1.6,
): { value: number; guide: number | null } {
  let guide: number | null = null;
  let best = tolerancePct;
  const check = (t: number) => {
    const d = Math.abs(valuePct - t);
    if (d <= best) { best = d; guide = t; }
  };
  for (const t of targetsPct) check(t);
  for (const s of siblingsPct) check(s);
  return { value: guide ?? valuePct, guide };
}

export function carryTasteOffset(
  oldVal: number,
  oldIdeal: number,
  newIdeal: number,
  newMin: number,
  newMax: number,
): number {
  const offset = oldVal - oldIdeal;
  return Math.max(newMin, Math.min(newMax, newIdeal + offset));
}
```

## 6. Color, Tinted-Shadow, and Adaptive Photo-Scrim Solver

Never warn a user that their brand color fails contrast. Resolve it mathematically into WCAG compliance, soften excessive neon saturation into the host surface world, derive hue-tinted shadow RGB channels, and calculate an adaptive scrim opacity for photography.

```ts
type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance([r, g, b]: RGB): number {
  const f = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(a: RGB, b: RGB): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

export function repairContrast(fg: RGB, bg: RGB, minRatio = 4.5): RGB {
  if (contrastRatio(fg, bg) >= minRatio) return fg;
  const bgLum = luminance(bg);
  const target: RGB = bgLum > 0.35 ? [36, 29, 23] : [252, 249, 242];
  let lo = 0, hi = 1, best = target;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const mixed: RGB = [
      Math.round(fg[0] + (target[0] - fg[0]) * mid),
      Math.round(fg[1] + (target[1] - fg[1]) * mid),
      Math.round(fg[2] + (target[2] - fg[2]) * mid),
    ];
    if (contrastRatio(mixed, bg) >= minRatio) { best = mixed; hi = mid; }
    else { lo = mid; }
  }
  return best;
}
```

## 7. Exact Binary-Search Typography Auto-Fit

Replace rough string-length guesses with exact measurement (Canvas `measureText` or offscreen/DOM overflow check) so runaway titles never clip and short headlines keep full presence.

```ts
export function fitFontSize(
  measureLines: (fontPx: number) => { lines: number; maxWidth: number },
  boxWidth: number,
  maxLines: number,
  minPx: number,
  maxPx: number,
): number {
  let lo = minPx, hi = maxPx, best = minPx;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const { lines, maxWidth } = measureLines(mid);
    if (lines <= maxLines && maxWidth <= boxWidth + 0.5) { best = mid; lo = mid; }
    else { hi = mid; }
  }
  return Math.round(best * 10) / 10;
}
```

## 8. Studio Foley Audio Engine

Warm lowpass master bus, per-cue cooldown map, ±2.5% pitch and ±5% gain micro-variation, and strict guards for `document.hidden`, `userActivation`, and `prefers-reduced-motion`.

```ts
export type Cue = "lift" | "tick" | "plop" | "paper" | "pick" | "chime" | "publish";
const COOLDOWN: Record<Cue, number> = { lift: 105, tick: 90, plop: 130, paper: 180, pick: 100, chime: 320, publish: 600 };

export function createFoley(storageKey: string) {
  let ctx: AudioContext | null = null;
  let bus: GainNode | null = null;
  const lastAt = new Map<Cue, number>();
  let muted = (() => { try { return localStorage.getItem(storageKey) === "off"; } catch { return false; } })();

  const ready = (): { c: AudioContext; out: GainNode } | null => {
    if (muted || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ctx || ctx.state === "closed") {
      ctx = new AC();
      const gain = ctx.createGain();
      gain.gain.value = 0.42;
      const warm = ctx.createBiquadFilter();
      warm.type = "lowpass";
      warm.frequency.value = 5400;
      warm.Q.value = 0.4;
      gain.connect(warm).connect(ctx.destination);
      bus = gain;
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return bus ? { c: ctx, out: bus } : null;
  };

  return {
    get muted() { return muted; },
    setMuted(next: boolean) {
      muted = next;
      try { localStorage.setItem(storageKey, next ? "off" : "on"); } catch {}
    },
    canPlay(cue: Cue) {
      const now = performance.now();
      if (now - (lastAt.get(cue) ?? -Infinity) < COOLDOWN[cue]) return null;
      const env = ready();
      if (!env) return null;
      lastAt.set(cue, now);
      return { ...env, pitch: 0.975 + Math.random() * 0.05, level: 0.95 + Math.random() * 0.1 };
    },
  };
}
```

## 9. Coalesced Immutable History and Typed AI Ops

```ts
export type Op =
  | { op: "setText"; id: string; field: string; value: string }
  | { op: "reorder"; order: string[] }
  | { op: "setPalette"; accent: string }
  | { op: "placePhoto"; targetId: string; photoId: string; side: "left" | "right" };

export function applyOps<Doc>(doc: Doc, ops: Op[], reduce: (d: Doc, o: Op) => Doc, solve: (d: Doc) => Doc): Doc {
  return solve(ops.reduce(reduce, doc));
}
```

Every AI suggestion returns `Op[]`, runs through `applyOps` with the exact same `solve` function as pointer drags, previews live on the canvas with a before/after summary, and commits as one single undo step on Keep.
