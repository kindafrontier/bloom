# Bloom Solver and Physics Blueprints

Production TypeScript patterns behind any fluid, impossible-to-break interactive surface. Keep every solver and physics function completely free of DOM calls so it unit-tests directly in Node and ports cleanly across React, Canvas, SwiftUI, Reanimated, and Flutter.

## 1. Unified Pointer Controller with Velocity Tracker

One `AbortController`-backed controller owns every drag, resize, seam slide, trim, pan, and scrub, tracking an 80 ms sliding window of pointer samples so release hands true velocity (`vx, vy` in px/s) directly to your settle spring.

```ts
export type Velocity = { vx: number; vy: number };

export type DragHandlers = {
  threshold: number; // 3 px for mouse, 8 px for touch
  onStart?(down: PointerEvent): void;
  onMove(ev: PointerEvent, velocity: Velocity): void;
  onFinish(commit: boolean, velocity: Velocity): void;
};

export function watchDrag(down: PointerEvent, handlers: DragHandlers): () => void {
  const abort = new AbortController();
  const { signal } = abort;
  const { clientX, clientY, pointerId } = down;
  const samples: Array<{ x: number; y: number; t: number }> = [{ x: clientX, y: clientY, t: performance.now() }];
  let active = false;

  const velocityAt = (now: number): Velocity => {
    const cutoff = now - 80;
    while (samples.length > 2 && samples[0].t < cutoff) samples.shift();
    const first = samples[0];
    const last = samples[samples.length - 1];
    const dt = (last.t - first.t) / 1000;
    if (dt < 0.008) return { vx: 0, vy: 0 };
    return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
  };

  const end = (commit: boolean) => {
    if (signal.aborted) return;
    abort.abort();
    const v = commit ? velocityAt(performance.now()) : { vx: 0, vy: 0 };
    if (active) handlers.onFinish(commit, v);
    active = false;
  };

  window.addEventListener("pointermove", (ev) => {
    if (ev.pointerId !== pointerId) return;
    const now = performance.now();
    samples.push({ x: ev.clientX, y: ev.clientY, t: now });
    if (!active) {
      if (Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < handlers.threshold) return;
      active = true;
      window.getSelection()?.removeAllRanges();
      handlers.onStart?.(down);
    }
    ev.preventDefault();
    handlers.onMove(ev, velocityAt(now));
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

## 2. Hyperbolic Rubber-Band Resistance

Hard `Math.min / Math.max` clamping during a drag feels like hitting concrete. Stretch softly past boundaries with an asymptotic rubber-band curve while dragging, then spring cleanly back to `[min, max]` on release.

```ts
export function rubberBand(value: number, min: number, max: number, span = 120, tension = 0.55): number {
  if (value >= min && value <= max) return value;
  const edge = value < min ? min : max;
  const over = Math.abs(value - edge);
  const damped = (over * tension * span) / (over * tension + span);
  return value < min ? min - damped : max + damped;
}
```

## 3. Flick Projection and Velocity-Preserving Spring Handoff

A quick flick toward the next drawer detent, carousel page, card slot, or column should land there naturally instead of snapping backward. Project where the pointer's momentum would carry the item, pick the nearest legal target, and hand the exact release velocity (`vx, vy`) into the spring.

```ts
export function projectLanding(position: number, velocityPxPerSec: number, decayPerMs = 0.996): number {
  const rate = -1000 * Math.log(decayPerMs);
  return position + velocityPxPerSec / rate;
}

export function chooseFlickTarget(
  position: number,
  velocity: number,
  stops: number[],
): number {
  const projected = projectLanding(position, velocity);
  let best = stops[0];
  let bestDist = Infinity;
  for (const s of stops) {
    const d = Math.abs(projected - s);
    if (d < bestDist) { bestDist = d; best = s; }
  }
  return best;
}
```

## 4. Hysteretic Magnetic Detents (Zero Boundary Jitter)

Plain distance checks flicker when the pointer sits right on the snap edge. Use a tighter `enter` radius to pull into a guide and a wider `exit` radius to break free, so magnetic guides lock crisply like physical brass detents.

```ts
export type DetentState = { lockedTarget: number | null };

export function snapWithHysteresis(
  raw: number,
  targets: number[],
  state: DetentState,
  opts: { enter?: number; exit?: number } = {},
): { value: number; guide: number | null; justSnapped: boolean } {
  const enter = opts.enter ?? 1.4;
  const exit = opts.exit ?? enter * 1.65;

  if (state.lockedTarget !== null) {
    if (Math.abs(raw - state.lockedTarget) <= exit) {
      return { value: state.lockedTarget, guide: state.lockedTarget, justSnapped: false };
    }
    state.lockedTarget = null;
  }

  let bestTarget: number | null = null;
  let bestDist = enter;
  for (const t of targets) {
    const d = Math.abs(raw - t);
    if (d <= bestDist) { bestDist = d; bestTarget = t; }
  }

  if (bestTarget !== null) {
    state.lockedTarget = bestTarget;
    return { value: bestTarget, guide: bestTarget, justSnapped: true };
  }
  return { value: raw, guide: null, justSnapped: false };
}
```

## 5. Cursor-Anchored Zoom and Inertial Pan Camera

For infinite canvases, spatial boards, node graphs, maps, and zoomable timelines, keep the exact world coordinate under the cursor or pinch midpoint pinned while zooming, and decay pan velocity smoothly after release.

```ts
export type Camera = { x: number; y: number; zoom: number; vx: number; vy: number };

export function screenToWorld(cam: Camera, sx: number, sy: number): { x: number; y: number } {
  return { x: (sx - cam.x) / cam.zoom, y: (sy - cam.y) / cam.zoom };
}

export function zoomAtPoint(
  cam: Camera,
  nextZoomRaw: number,
  anchorScreenX: number,
  anchorScreenY: number,
  minZoom = 0.2,
  maxZoom = 4,
): Camera {
  const zoom = Math.max(minZoom, Math.min(maxZoom, nextZoomRaw));
  const wx = (anchorScreenX - cam.x) / cam.zoom;
  const wy = (anchorScreenY - cam.y) / cam.zoom;
  return {
    ...cam,
    zoom,
    x: anchorScreenX - wx * zoom,
    y: anchorScreenY - wy * zoom,
  };
}

export function stepCameraInertia(cam: Camera, dtSeconds: number, friction = 7.5): boolean {
  const dt = Math.min(0.032, Math.max(0.001, dtSeconds));
  const decay = Math.exp(-friction * dt);
  cam.x += cam.vx * dt;
  cam.y += cam.vy * dt;
  cam.vx *= decay;
  cam.vy *= decay;
  if (Math.hypot(cam.vx, cam.vy) < 4) {
    cam.vx = 0; cam.vy = 0;
    return false;
  }
  return true;
}
```

## 6. Timeline / Track Ripple and Collision Solver

When dragging a clip, calendar block, or roadmap bar on a shared track, neighbors ripple cleanly out of the way rather than overlapping. Feed the returned target positions into your spring engine for fluid 60 fps displacement.

```ts
export type Clip = { id: string; start: number; duration: number; locked?: boolean };

export function solveTrackMove(
  clips: Clip[],
  movingId: string,
  desiredStart: number,
  opts: { minStart?: number; gap?: number } = {},
): Clip[] {
  const minStart = opts.minStart ?? 0;
  const gap = opts.gap ?? 0;
  const active = clips.find((c) => c.id === movingId);
  if (!active) return clips;

  const placed: Clip = { ...active, start: Math.max(minStart, desiredStart) };
  const others = clips
    .filter((c) => c.id !== movingId)
    .map((c) => ({ ...c }))
    .sort((a, b) => a.start - b.start);

  const out: Clip[] = [];
  let cursor = minStart;

  for (const c of others) {
    const end = c.start + c.duration;
    const activeEnd = placed.start + placed.duration;
    const overlaps = c.start < activeEnd + gap && end + gap > placed.start;
    if (overlaps && !c.locked) {
      c.start = Math.max(activeEnd + gap, cursor);
    } else if (c.start < cursor && !c.locked) {
      c.start = cursor;
    }
    cursor = Math.max(cursor, c.start + c.duration + gap);
    out.push(c);
  }
  out.push(placed);
  return out.sort((a, b) => a.start - b.start);
}
```

## 7. Spatial Board / Node Collision Avoidance

When dropping cards, sticky notes, or graph nodes onto a spatial canvas, gently separate overlapping boxes around the active item so nothing gets buried underneath another card.

```ts
export type Box = { id: string; x: number; y: number; w: number; h: number; pinned?: boolean };

export function separateRects(boxes: Box[], anchorId: string, pad = 12, passes = 8): Box[] {
  const next = boxes.map((b) => ({ ...b }));
  for (let p = 0; p < passes; p++) {
    let moved = false;
    for (let i = 0; i < next.length; i++) {
      for (let j = i + 1; j < next.length; j++) {
        const a = next[i], b = next[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + pad;
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + pad;
        if (ox <= 0 || oy <= 0) continue;

        const aFixed = a.id === anchorId || a.pinned;
        const bFixed = b.id === anchorId || b.pinned;
        if (aFixed && bFixed) continue;

        const shareA = aFixed ? 0 : bFixed ? 1 : 0.5;
        const shareB = 1 - shareA;
        if (ox < oy) {
          const dir = a.x + a.w / 2 <= b.x + b.w / 2 ? -1 : 1;
          a.x += dir * ox * shareA;
          b.x -= dir * ox * shareB;
        } else {
          const dir = a.y + a.h / 2 <= b.y + b.h / 2 ? -1 : 1;
          a.y += dir * oy * shareA;
          b.y -= dir * oy * shareB;
        }
        moved = true;
      }
    }
    if (!moved) break;
  }
  return next;
}
```

## 8. Pure Split-Tree Layout and Seam Solver

Model multi-pane spreads, IDE workspaces, and document canvases as a normalized split tree (`Split | Zone`). Dragging a seam past its shut threshold folds the collapsed pane cleanly while protecting the last required content zone.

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

## 9. Hooke's Law Continuous Spring Engine (Canvas, Boards, Charts)

Run a dt-clamped semi-implicit Euler spring per word, card, bar, or node. Interruption is inherently seamless because velocity (`vx, vy`) and position persist continuously, and the loop returns `false` when settled so your render loop sleeps at 0% idle CPU.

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

## 10. Critically-Damped 18-Stop `linear(...)` Landmark FLIP

For DOM editors, kanban boards, reorderable lists, and layout switchers, snapshot both outer sections and inner landmarks before mutating, cancel in-flight animations first, and morph on a real spring curve (~3.5% overshoot).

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

## 11. Multi-Axis Snap and Taste-Offset Bands

Snap to artboard margins, centerlines, and sibling edges, and carry the user's chosen offset relative to the old default when switching trim, column count, or aspect ratio.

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

## 12. Color, Tinted-Shadow, and Adaptive Photo-Scrim Solver

Repair failing brand colors automatically into WCAG compliance, derive surface-tinted shadows without raw black, and deepen photographic scrims only as much as needed for clean legibility.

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

export function solvePhotoScrim(samplePhotoRgb: RGB, textRgb: RGB, minRatio = 4.5): number {
  const scrimRgb: RGB = luminance(textRgb) > 0.5 ? [20, 17, 14] : [250, 247, 240];
  let lo = 0, hi = 0.85, best = 0.85;
  for (let i = 0; i < 12; i++) {
    const a = (lo + hi) / 2;
    const blended: RGB = [
      Math.round(samplePhotoRgb[0] * (1 - a) + scrimRgb[0] * a),
      Math.round(samplePhotoRgb[1] * (1 - a) + scrimRgb[1] * a),
      Math.round(samplePhotoRgb[2] * (1 - a) + scrimRgb[2] * a),
    ];
    if (contrastRatio(textRgb, blended) >= minRatio) { best = a; hi = a; }
    else { lo = a; }
  }
  return Math.round(best * 100) / 100;
}
```

## 13. Exact Binary-Search Typography Auto-Fit

Measure actual line count and overflow via binary search so runaway titles, narrow columns, and crowded chart labels never clip while short headlines keep full presence.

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

## 14. Studio Foley Audio, Coalesced History, and Typed AI Ops

Route optional foley through a warm 5.4 kHz lowpass bus with cooldowns, pitch/gain micro-variation, and strict guards for `document.hidden`, `userActivation`, and `prefers-reduced-motion`.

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

Coalesce typing within ~1.2 s per field and route every AI edit through typed `Op[]` patches into the exact same solver:

```ts
export type Op =
  | { op: "setText"; id: string; field: string; value: string }
  | { op: "reorder"; order: string[] }
  | { op: "moveItem"; id: string; x: number; y: number }
  | { op: "setRange"; id: string; start: number; duration: number }
  | { op: "setPalette"; accent: string }
  | { op: "placePhoto"; targetId: string; photoId: string; side: "left" | "right" };

export function applyOps<Doc>(doc: Doc, ops: Op[], reduce: (d: Doc, o: Op) => Doc, solve: (d: Doc) => Doc): Doc {
  return solve(ops.reduce(reduce, doc));
}
```
