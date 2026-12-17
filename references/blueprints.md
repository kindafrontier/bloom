# Bloom blueprints

These are the code shapes behind Bloom. Treat them as defaults to adapt, not as a library to paste without reading the host code.

The rule behind every pattern: the hand gets a live preview, the solver owns validity, history gets one clean commit.

## 1. Module map

Keep these concerns in separate files so the solver can be tested without a browser.

```
model.ts        Semantic document, IDs, pure helpers, validation. No DOM.
solve.ts        constrain, harmonize, resolve, snapFrame, makeRoom, arrangeFrames.
stage/          DOM rendering, zones, handles, ghosts, guides. Reads model and solves output.
drag.ts         Pointer capture, thresholds, live preview, cancel, commit.
motion.ts       FLIP snapshots, spring easing, reduced motion.
history.ts      Immutable snapshots, grouping, undo and redo, packed storage.
store.ts        Load, local draft, save, conflict, publish. One source of truth.
start/          Job-first onboarding, live preview, seeds.
export/         Published HTML/CSS, Canvas, SVG, ZIP. Same model, same solver.
```

If a codebase mixes these layers, fix that before adding features. Most brittle editors are brittle because pointer moves mutate the document and the DOM at the same time.

## 2. Pointer drag controller

One controller owns every drag in the editor. Here is the shape:

```ts
type Drag = {
  threshold: number;
  move(ev: PointerEvent): void;
  finish(commit: boolean): void;
};

function watchDrag(down: PointerEvent, drag: Drag, bind: (stop: AbortSignal) => void): () => void {
  const abort = new AbortController();
  const { signal } = abort;
  const { clientX, clientY, pointerId } = down;
  let active = false;

  const end = (commit: boolean) => {
    abort.abort();
    if (active) drag.finish(commit);
    active = false;
  };

  window.addEventListener("pointermove", (ev) => {
    if (ev.pointerId !== pointerId) return;
    if (!active) {
      const distance = Math.hypot(ev.clientX - clientX, ev.clientY - clientY);
      if (distance < drag.threshold) return;
      active = true;
      window.getSelection()?.removeAllRanges();
    }
    ev.preventDefault();
    drag.move(ev);
  }, { passive: false, signal });

  window.addEventListener("pointerup", (ev) => {
    if (ev.pointerId === pointerId) end(true);
  }, { signal });
  window.addEventListener("pointercancel", () => end(false), { signal });
  window.addEventListener("blur", () => end(false), { signal });
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      end(false);
    }
  }, { capture: true, signal });

  bind(signal);
  return () => end(false);
}
```

Rules that make the controller feel right:

- Use 3 px for a mouse, 8 px for touch. Below the threshold, the browser click stays a click.
- Call `finish` only after the threshold. A tap or click keeps its normal meaning.
- Suppress the click that follows a drag with an `afterDrag` flag, or blur the contenteditable at drag start.
- Attach to `window`, not the element. The pointer leaves the object on almost every real drag.
- Use `AbortController` so cancel, Escape, blur, and unmount remove every listener in one call.
- Cancel on a second touch and on `pointercancel`. A dropped gesture must never leave a stuck ghost.
- Set `touch-action: none` on grips and handles, not on the whole page. The page still has to scroll.
- Do not push document updates into React state inside `pointermove`. For DOM-positioned objects, write CSS custom properties or transforms directly. For React-rendered previews, keep one preview state and commit once.

## 3. Direct manipulation recipe

For each gesture, write down four phases:

1. **Press.** Record the pointer, the object, the grab offset inside the object, and the starting model. Add a pressed or lifted style within 100 ms.
2. **Preview.** On every move after the threshold, compute the next model with the solver and render it in the real canvas. Use a ghost for insertions. Show guides only for active snaps. Suspend CSS transitions on moving properties.
3. **Commit.** On release, solve once more, compare with the starting model, and write one history entry if it changed. Select the object. Announce the change for assistive technology. Trigger the settle animation.
4. **Cancel.** On Escape, blur, `pointercancel`, or undo, restore the starting styles, remove ghosts and guides, and write nothing.

Worked examples:

- **Move an element inside a section.** Preview the real element at the snapped frame. Disable transitions while `data-resizing` is set. Show x and y guides through CSS variables on the board. On release, write the frame once and let the grid reflow.
- **Move an element to another section.** While the pointer is over another section, preview the destination with a `--drop-height` placeholder and mark it `data-receiving`. On drop, transfer the element once, insert at the pointer, and keep one undo step.
- **Reorder sections.** Lift a chip at the pointer, reorder a preview list live, and let FLIP animate the other sections to their new positions. Do not use HTML5 drag-and-drop for the primary move. Keep it only as a fallback for dragging from a separate panel.
- **Resize.** Drag an edge or corner. Clamp to live bounds and minimum size. Snap to the center line symmetrically when within a few pixels. Show real units in a small bubble near the pointer. Move one step with arrow keys and five with Shift plus arrow.
- **Drop a photo.** Preview cover placement and focal point in the real frame. On drop, keep the paragraph and place the photo on the chosen side. A single file fills one slot. Several files create a gallery. One undo reverses the whole drop.
- **Drop a file.** Validate type and size before reading. Shrink large images before storing. Refuse invalid data with a clear message and keep the old image.

## 4. Normalized frames and constraints

Horizontal coordinates are thousandths of the content width. Vertical position is in flow pixels. Width is a span in thousandths. Heights come from live text and media.

```ts
export type Frame = { x: number; y: number; w: number };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));

export function constrain(box: Frame): Frame {
  const w = clamp(box.w, 135, 1000);
  return { x: clamp(box.x, 0, 1000 - w), y: clamp(box.y, 0, 4000), w };
}
```

Why this works across widths:

- `x` and `w` are proportional to the content width, so the same layout survives 390 px and 1440 px without storing two models.
- `y` is flow, not absolute page pixels, so wrapped text and tall images push what follows instead of colliding with it.
- A minimum width of 135 thousandths keeps an element readable at phone width.
- The clamp runs on read, after every move, after snapping, and before commit. Invalid values never render.

For a single-size canvas such as a flyer or slide, use the same idea in the design's own coordinate units (for example, 0 to 1000 in both axes). Clamp width and height to minimums, then clamp position to `0..1000-size`. Keep crop and focal point as percentages, not pixels.

## 5. Snapping, guides, and making room

Snap to parent edges and center line, sibling edges and centers, and top edges. Return both the snapped box and which guide is active.

```ts
export function snapFrame(input: Frame, siblings: Frame[], width: number) {
  const box = constrain(input);
  let dx = 9 * 1000 / width; // 9 screen pixels in model units
  let dy = 9;
  let guideX: number | undefined;
  let guideY: number | undefined;

  for (const edge of [0, 500, 1000, ...siblings.flatMap(b => [b.x, b.x + b.w / 2, b.x + b.w])]) {
    for (const offset of [0, box.w / 2, box.w]) {
      const diff = edge - offset - box.x;
      if (Math.abs(diff) < Math.abs(dx) && edge >= offset && edge - offset + box.w <= 1000) {
        dx = diff;
        guideX = edge;
      }
    }
  }

  for (const y of [0, ...siblings.map(b => b.y)]) {
    if (Math.abs(y - box.y) < Math.abs(dy)) {
      dy = y - box.y;
      guideY = y;
    }
  }

  return {
    box: constrain({ ...box, x: box.x + (guideX === undefined ? 0 : dx), y: guideY ?? box.y }),
    guideX,
    guideY,
  };
}
```

Rules for guides:

- Convert the threshold from screen pixels to model units: `9 * 1000 / width`. A 9 px pull feels the same at every viewport.
- Clamp after snapping. A snapped position that violates bounds is not a snap.
- Show a guide only while a snap is active. Render it with `data-snap-x`, `data-snap-y`, and `--guide-x`, `--guide-y`.
- Hide persistent selection handles while dragging so the canvas stays quiet.
- Snap to siblings only when the candidate keeps the object inside bounds.

`makeRoom` preserves the pointer's position and moves only neighbors that collide. Process placed objects and waiting objects in vertical order. Use measured heights, not guesses.

```ts
// Uses Frame and constrain from section 4. Heights come from the live DOM for the current width.
export type Frames = Record<string, Frame>;
const overlaps = (a: Frame, b: Frame) => a.x < b.x + b.w && b.x < a.x + a.w;

export function makeRoom(frames: Frames, heights: Record<string, number>, key: string, box: Frame, height: number): Frames {
  const placed: Frames = Object.create(null);
  placed[key] = box;
  const waiting = Object.entries(frames).filter(([id]) => id !== key).sort(([, a], [, b]) => a.y - b.y);

  for (const [id, frame] of waiting) {
    const current = { ...frame };
    for (const [other, occupied] of Object.entries(placed).sort(([, a], [, b]) => a.y - b.y)) {
      if (!overlaps(current, occupied) || current.y + (heights[id] ?? 0) <= occupied.y) continue;
      const bottom = occupied.y + (other === key ? height : heights[other] ?? 0);
      current.y = Math.max(current.y, Math.ceil(bottom));
    }
    placed[id] = constrain(current);
  }
  return placed;
}
```

The key detail: only push down. Never swap, never jump a neighbor above the moving object. The person sees where the piece will land before release, and the result matches what they saw.

## 6. From free frames to flowing layout

`arrangeFrames` turns free frames into CSS grid rows, columns, and spans. That is what makes the published page survive without JavaScript and stay sane on phones.

- Sort frames by `y`, then `x`.
- Start a new track when the `y` does not match the previous track or the new frame overlaps anything in the current track.
- A cell spans columns `x + 1 / span w` and rows from its start track to the next element in its way.
- Row sizes are `minmax(previousGap, auto)`. Real text wrapping expands the track, and the cell below moves down without a script.
- On narrow screens, give every element `grid-column: 1 / -1` and its own row. The page becomes one readable column.
- The published page uses the same model. The editor and the public page do not keep two different layouts.

For a fixed-format canvas such as a flyer, keep the design's own grid or normalized coordinates and scale the stage with container queries. Keep text as live text until export.

## 7. FLIP settle

Snapshot visible rects before the framework writes the DOM, then animate from the old visual rect to the new one.

```ts
const SPRING_STOPS = [
  "0", ".124 5%", ".368 10%", ".611 15%", ".8 20%", ".926 25%", ".996 30%",
  "1.027 35%", "1.035 40%", "1.031 45%", "1.022 50%", "1.014 55%", "1.007 60%",
  "1.003 65%", "1 70%", ".999 75%", ".999 90%", "1",
];
export const SPRING_EASE = `linear(${SPRING_STOPS.join(", ")})`;

function springAnimate(el: HTMLElement, keyframes: Keyframe[], duration: number) {
  if (reducedMotion() || typeof el.animate !== "function") return null;
  return el.animate(keyframes, { duration, easing: SPRING_EASE });
}
```

The component does four things on update:

1. Before the DOM write (`getSnapshotBeforeUpdate`), read the visible rect of each section, plus key inner parts for template and layout morphs.
2. After the DOM write, read the new rects. For a moved section, animate `translateY(oldTop - newTop)` to `none` over 300 ms.
3. For a new section or ghost, animate from `translateY(-8px) scale(.965)` with clipped height to its natural size over 290 ms. For the freshly dropped item, a short `scale(1.012)` to `none` marks the landing.
4. Cancel in-flight animations before starting the next one. For inner parts, clamp scale to `0.7..1.35`, animate from old offset and scale with opacity `.86`, then settle to `none` and `1`.

Rules:

- The spring peaks around 3.5 percent overshoot and settles in about 300 ms. Do not increase it past 4 percent.
- Animate transform and opacity. Do not animate layout properties.
- Under `prefers-reduced-motion: reduce`, skip the animations and land at once.
- Give the easing a token name (`--motion-settle`, `--ease-settle`) and use the same curve in CSS and JavaScript.
- Animate only the elements that moved or resized. Animating the whole page makes every edit feel seasick.

## 8. Constraint solver and taste offsets

The pattern applies to any editor with coupled values.

```
harmonize(previous, next, cause) -> next, adjusted to be valid
resolve(recipe) -> layout in concrete points for every renderer
```

**Cause-aware.** Name the field the person moved. A trim drag changes the best text size and legal column counts. A text size drag changes only text size and leading. The solver reacts to what changed instead of resetting everything.

**Bands.** Each value has a legal range derived from the rest of the layout. A column count is legal only if its text measure band is not empty. If a drag empties the band for three columns, step down to two and keep the drag live. The control should offer only legal column counts.

**Detents.** Snap to nice points inside the band: equal margins, standard single-column measure, textbook page sizes, quarter-inch trim steps, center lines. Use a short pull distance and show a bubble with the real value.

**Taste offsets.** When the cause is a layout change such as trim, columns, or margin, compute how far the old value sat from the old best value. Carry that offset to the new best value and clamp it into the new band. When the cause is the value itself, clamp the requested value into its band. The person's tighter or looser setting survives every later drag.

**One solver everywhere.** The studio, the server route, the specimen build, and the export all call `harmonize` and `resolve`. A hand-made request cannot reach the renderer with an unharmonized recipe.

A compact TypeScript sketch. `Recipe`, `Cause`, `bestSize()`, and `sizeBand()` come from the host model.

```ts
type Band = readonly [number, number];
const clamp = (n: number, band: Band) => Math.max(band[0], Math.min(band[1], n));

function harmonize(prev: Recipe, next: Recipe, cause: Cause): Recipe {
  const page = { ...next.page };
  const layoutChange = cause === "trim" || cause === "columns" || cause === "margin";
  if (layoutChange) {
    const offset = prev.page.textPt - bestSize(prev);
    page.textPt = clamp(bestSize({ ...next, page }) + offset, sizeBand({ ...next, page }));
  } else if (cause === "size") {
    page.textPt = clamp(next.page.textPt, sizeBand(next));
  }
  while (page.columns > 1) {
    const [lo, hi] = sizeBand({ ...next, page });
    if (lo <= hi) break;
    page.columns -= 1;
  }
  const [lo, hi] = sizeBand({ ...next, page });
  page.textPt = clamp(page.textPt, [lo, hi]);
  return { ...next, page };
}
```

The sketch omits the real formulas. In a real editor, make `sizeBand` return `readonly [number, number]` and keep the calculation in one tested module. Never duplicate a range in a slider, a server route, and a stylesheet.

## 9. Guardrails that make ugly hard

**Contrast resolver.** Do not show a warning and let the person ship unreadable text. Resolve the palette.

```ts
const deepen = (c: string, dk: string, bg: string) => {
  let t = 0, out = c;
  while (contrastRatio(out, bg) < 4.5 && t < 1) {
    t += 0.1;
    out = mixHex(c, dk, t);
  }
  return out;
};

export function resolvePalette(d: Pick<Design, "tone" | "photo" | "dim">, b: BrandKit): ResolvedPalette {
  const dk = brandCol(b, "dk"), pri = brandCol(b, "pri"), acc = brandCol(b, "acc"), hi = brandCol(b, "hi");
  const tone = d.tone === "photo" && !d.photo ? "pri" : d.tone;
  let bg = tone === "photo" ? dk : brandCol(b, tone as BrandColorId);
  if (Math.max(contrastRatio(WHITE_HEX, bg), contrastRatio(dk, bg)) < 4.5) bg = deepen(bg, dk, WHITE_HEX);
  const onDark = contrastRatio(WHITE_HEX, bg) >= contrastRatio(dk, bg);
  const fg = onDark ? WHITE_HEX : dk;
  let k = onDark ? hi : deepen(acc, dk, bg);
  if (contrastRatio(k, bg) < 4.5) k = fg;
  const panel = tone === "photo" ? pri : bg;
  const sh = tone === "photo" ? dk : bg;
  return { bg, fg, k, ac: onDark ? hi : acc, panel, sh, shRgb: parseHexRgb(sh).join(" "), ink: dk, dim: d.dim / 100 };
}
```

The same module validates brand hex colors and raster data URIs before use. Invalid input never reaches Canvas or SVG.

**Auto-fit.** Title size scales with length so a long title shrinks instead of overflowing. A square-root fit with a floor and a ceiling works well.

```ts
const tfit = d.L === "verse"
  ? Math.max(0.5, Math.min(1.15, Math.sqrt(110 / Math.max(20, titleLength))))
  : Math.max(0.42, Math.min(1, Math.sqrt(15 / Math.max(15, titleLength))));
```

Keep the formula in the model. The DOM stage, Canvas export, and SVG export all read the same fitted value.

**Per-size overrides.** A design is authored once and rendered at every size. Store overrides per size: focal point `fx` and `fy`, and optional size multipliers for title, subtitle, kicker, and meta. Changing size reflows from the semantic template and preserves the focal point. It does not scale a screenshot.

**One model, many renderers.** Render the same `Design` through DOM for editing, Canvas 2D for PNG and JPEG, SVG for vector export, and a ZIP for every size. If an output needs its own layout logic, it will drift. Put layout in the model and resolver.

**Clamps in the model.** Element size is clamped to 75 to 150 percent. Remove cleanup deletes alignment and frame entries with the element. Order helpers dedupe and validate IDs. All of this is pure and testable outside the browser.

## 10. History, drafts, and conflicts

```ts
export function edit<T>(state: History<T>, action: Edit<T>): History<T> {
  if (action === "undo") return state.past.length
    ? { value: state.past.at(-1)!, past: state.past.slice(0, -1), future: [...state.future, state.value] }
    : state;
  if (action === "redo") return state.future.length
    ? { value: state.future.at(-1)!, past: [...state.past, state.value], future: state.future.slice(0, -1) }
    : state;
  if (state.value === action.value) return state;
  const typing = Boolean(action.group) && action.group === state.group && action.at !== undefined && state.at !== undefined && action.at - state.at <= 1200;
  return {
    value: action.value,
    past: typing ? state.past : [...state.past.slice(-59), state.value],
    future: [],
    group: action.group,
    at: action.at,
  };
}
```

How to use it:

- Pass the active element as `group` for typing edits. A pause over 1.2 seconds starts a new undo step. Pointer drags pass no group and commit once on release.
- Keep hover previews (palette preview, photo preview) in a separate `preview` layer merged only for display. They never enter history.
- Persist undo stacks in `sessionStorage` with short keys for photos and text so refresh keeps the steps. Fall back to fewer steps, then drop history, before failing the draft save.
- Save local drafts under a workspace key. A guest can edit before sign-in. When sign-in arrives, merge without moving a guest draft into another workspace.
- When the server returns a newer revision, compare base revisions and offer both copies. Keep the local draft until the person resolves.
- After a save response, accept only the exact sent document as clean. Typing that happened after the send stays dirty.
- Close floating panels whose target block no longer exists after undo or removal.
- On delete, show a toast with Undo. On publish, verify the signed-out public URL before offering it.

## 11. Onboarding

- The first screen starts from the person's task or project, not from tools. One name opens a draft in the editor. The guided path is optional.
- The guided path asks one plain question per screen: name, place, time, what to add, a look, review. It saves progress in the tab so a refresh resumes.
- Known facts come from an existing source with a visible preview. Unknown facts are omitted. Private account fields are never offered as public site content.
- The live preview renders on the same screen while the person answers. Template and palette choices are real miniatures, not labels.
- The review screen has Edit as a primary action. Publishing gives a link and checks that link signed out.
- No mandatory build screen. No artificial waits. No sign-in wall before editing. If browser storage fails, keep the draft in memory for the tab and say so once.

## 12. Motion tokens and the frame budget

One set of motion values, shared by CSS and JavaScript:

| Token | Value | Use |
|---|---|---|
| Press | 90 ms | Press scale to 0.96 |
| Hover | 140 ms | Lift 2 px or raise elevation |
| Bloom | 220 ms, `cubic-bezier(.34, 1.36, .64, 1)` | Cards, trays, detent release, grow-in |
| Settle | 280 to 320 ms, under 4 percent overshoot | FLIP after layout change, release of a drag |
| Stagger | 28 to 45 ms per sibling, total under 260 ms | Rows and grids arriving together |
| Develop | 320 ms, ease out | Photos and images arriving |
| Ambient loop | 6 to 20 s, ease in out alternate | Drifting light, motes, sway |
| Page flip or large view change | up to 620 ms | Cover to spread or similar scene change |

Performance rules:

- One rAF loop for drag previews. Write transforms and CSS variables; avoid layout reads inside the move handler. Measure heights once per structural change or width change.
- Do not enable CSS transitions on a property while a drag is writing it. Use a `data-dragging` attribute to set `transition: none` on the moving object.
- Render the drag chip in `document.body` with `transform: translate3d(...)`. Ancestors with `backdrop-filter` or overflow clipping will break `position: fixed` inside them.
- A new object grows in only after it exists; do not mount heavyweight work during the drag.
- Scroll a newly added object into view only if it is offscreen. Use smooth scroll only when reduced motion is not set.
- Keep CLS at 0. Floating confirmations use `position: absolute` or a fixed layer outside layout.
- Measure at 390 x 844 with CDP CPU throttling at 4, and at 1440 x 900 at 2. Fail at INP of 100 ms or more, CLS above 0, or any frame interval of 20 ms or more during a core drag, scroll, or transition.

## 13. The living beauty layer in code

The beauty pass in [beauty.md](beauty.md) defines what to build. This section gives the working shapes. Keep the layer pure presentation: it never owns state, never blocks input, and never spends a frame it does not need.

### Warm tokens first

Put the beauty brief into one token file. Components read tokens; no component invents a gray. See [beauty.md](beauty.md) section 3 for a full starter set: warm neutrals, botanical accents, `--shadow-warm`, `--glow`, pebble radii, and motion values.

A warm shadow is three layers: a thin top highlight, a 1 px contact shadow, and a soft ambient shadow. All three use `rgb(var(--shadow-warm) / alpha)`, never black.

```css
.bloom-raised {
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .65),
    0 1px 2px rgb(var(--shadow-warm) / .10),
    0 10px 28px -8px rgb(var(--shadow-warm) / .28);
}
```

### Growth helper

Every arrival grows in. Use one helper so every surface speaks the same language.

```ts
export function growIn(el: Element | null, from: "card" | "section" | "photo" = "card") {
  if (!el || reducedMotion() || typeof (el as HTMLElement).animate !== "function") return null;
  const frames: Record<string, Keyframe[]> = {
    card: [
      { opacity: 0, transform: "translateY(6px) scale(.92)" },
      { opacity: 1, transform: "none" },
    ],
    section: [
      { opacity: 0, transform: "translateY(-8px) scale(.965)" },
      { opacity: 1, transform: "none" },
    ],
    photo: [
      { opacity: 0, transform: "scale(1.04)", filter: "saturate(.6)" },
      { opacity: 1, transform: "none", filter: "none" },
    ],
  };
  return (el as HTMLElement).animate(frames[from], {
    duration: from === "photo" ? 320 : 220,
    easing: "cubic-bezier(.34, 1.36, .64, 1)",
    fill: "backwards",
  });
}
```

- Cancel the previous animation for the same element before starting a new one.
- Set `transform-origin` to the opening button or touched zone before animating a card.
- Stagger siblings in JavaScript by `index * 35` ms; cancel all on the next gesture.
- Under reduced motion, return before animating. The element is visible at its final state.

### Ambient life component

One layer, behind content, pointer transparent, transform only. Pause when hidden or offscreen.

```ts
function mountAmbient(el: HTMLElement) {
  if (reducedMotion()) return () => {};
  let visible = !document.hidden;
  const sync = () => {
    visible = !document.hidden && el.getBoundingClientRect().bottom > 0;
    el.style.animationPlayState = visible ? "running" : "paused";
  };
  const io = new IntersectionObserver(sync, { rootMargin: "10%" });
  io.observe(el);
  document.addEventListener("visibilitychange", sync);
  return () => {
    io.disconnect();
    document.removeEventListener("visibilitychange", sync);
  };
}
```

CSS for the layer lives in [beauty.md](beauty.md) section 8. Drift two or three large low-alpha radial gradients on an 18 second alternate loop. If the host app already has a hero illustration, sway a decorative leaf or ribbon instead. No `filter: blur()` animation, no box-shadow animation, no canvas particle count above 40.

### Small wonder burst

A wonder is a handful of shapes for a few frames. Do not add a particle library for it.

```ts
const PETALS = [
  { angle: -160, distance: 46, size: 6, spin: -24 },
  { angle: -118, distance: 58, size: 5, spin: 18 },
  { angle: -74, distance: 52, size: 7, spin: 30 },
  { angle: -28, distance: 44, size: 5, spin: -12 },
];

export function petalRing(x: number, y: number, host: HTMLElement) {
  if (reducedMotion()) return;
  const layer = document.createElement("div");
  layer.className = "bloom-wonders";
  layer.style.left = `${x}px`;
  layer.style.top = `${y}px`;
  host.appendChild(layer);
  for (const p of PETALS) {
    const petal = document.createElement("span");
    petal.className = "bloom-petal";
    petal.style.setProperty("--dx", `${Math.cos(p.angle * Math.PI / 180) * p.distance}px`);
    petal.style.setProperty("--dy", `${Math.sin(p.angle * Math.PI / 180) * p.distance - 18}px`);
    petal.style.setProperty("--size", `${p.size}px`);
    petal.style.setProperty("--spin", `${p.spin}deg`);
    layer.appendChild(petal);
  }
  layer.firstElementChild?.addEventListener("animationend", () => layer.remove(), { once: true });
  setTimeout(() => layer.remove(), 900);
}
```

```css
.bloom-wonders { position: fixed; z-index: 60; pointer-events: none; }
.bloom-petal {
  position: absolute;
  width: var(--size); height: var(--size);
  border-radius: 60% 40% 55% 45%;
  background: var(--blossom);
  opacity: 0;
  animation: petal 520ms cubic-bezier(.22, 1, .36, 1) forwards;
}
@keyframes petal {
  0% { opacity: .55; transform: translate(0, 0) rotate(0) scale(.6); }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)) rotate(var(--spin)) scale(1); }
}
```

Render wonders in a fixed body-level layer, like the drag chip. Cap to one burst at a time; a new gesture replaces the old burst. Skip under reduced motion. Never move layout.

### Sound manager

One singleton, unlocked on the first user gesture, mute persisted, natural samples. The full class is in [beauty.md](beauty.md) section 9. Wire one sound per core moment, never on hover, scroll, or typing. Call `sound.play("detent")` at the same moment the glint fires; sound and picture must share a frame.

Quality gate: listen on laptop speakers, headphones, and a phone at low volume. Harsh, clicky, or hissy samples fail the beauty pass.

### Palette harmony in the resolver

Extend `resolvePalette` from section 9 to return the presentation bundle from [beauty.md](beauty.md) section 6: `bg`, `ink`, `accent`, `accentSoft`, `shadowRgb`, `glow`, `border`. Every renderer, editor, published page, PNG, SVG, and email reads the same bundle. This is how the brand stays recognizable while the world stays warm.

### Check in the trace

- Ambient layer: zero layout reads, zero paint storms; a 10 second idle trace shows no frame over 20 ms.
- Grow-in: cancel before re-measure, no cumulative layout shift.
- Wonder: at most 12 nodes for under 700 ms, removed on `animationend` and by timeout.
- Sound: decoded buffers cached; no network wait at play time.

## 14. AI edits inside the solver

- Represent an AI answer as a typed patch to the document or recipe, not as generated HTML, CSS, or DOM calls.
- Run the patch through the same `harmonize` and `resolve` as a person's handles. A helper cannot produce a layout that hand controls could not.
- Compile or render a preview, pulse the changed zones once, list each change as setting: before to after, and offer Keep and Discard. Keep writes one history entry.
- Validate picture subjects before applying. A language model that substitutes library pictures for a person's photos has to be refused. Keep manually positioned pictures unless the person asks to move them.
- Save generated pictures into named slots with focal point and crop. Show them before applying. Never overwrite a personal photo silently.
- Send only selected public content. Keep private records, contact lists, payment details, and personal data out of the request. Hide model names and timings from the interface.
- Preserve taste offsets and existing overrides across helper edits unless the patch explicitly changes that field.
