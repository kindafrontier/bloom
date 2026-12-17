# Bloom Surfaces and Stack Adapters

How to apply Bloom cleanly across eight different interactive surface archetypes and five engineering stacks without forcing a canvas-studio template onto a utility tool or fighting your framework.

## Part 1. Eight Surface Archetypes

### 1. Documents, Spreads, and Block Editors (Tier 2–3)
- **Solver owns:** Column split tree, margin bounds, live line wrap around floating plates, required primary flow guard, typing coalescing.
- **Moves 1:1:** Dragged floating plates, column seams, margin handles, and lifted blocks.
- **Springs:** Displaced words (Hooke's law on canvas) or sibling blocks (18-stop `linear()` FLIP on DOM), plus smooth collapse when a seam crosses its shut threshold.
- **Auto-repairs:** Never crushes columns to single-word lines; blocks deletion of the last required flow; preserves taste offsets across page sizes.
- **At rest:** Looks like a finished book, letter, or essay, with zero permanent drag grips or dashed outlines.

### 2. Website, Email, and Page Builders (Tier 3)
- **Solver owns:** Semantic section order, responsive grid tracks, side-by-side photo drop splits, WCAG contrast, adaptive photo scrims, runaway headline auto-fit.
- **Moves 1:1:** Dragged section chip (`translate3d`), dragged photo payload, and media-width split handle.
- **Springs:** Live drop-seam expansion, outer section + inner landmark FLIP when switching templates/layouts, smooth Desktop <-> Phone frame morph.
- **Auto-repairs:** Repaired neon/light accents, deepened photo scrims, wrapped unbreakable URLs, zero horizontal scroll at 390 px and 200% zoom.
- **At rest:** Reads as a live published site; controls appear only on hover, focus, or selection.

### 3. Graphics, Posters, Slides, and Cards (Tier 3)
- **Solver owns:** Single semantic model across aspect ratios (`1:1`, `4:5`, `9:16`, `16:9`), focal points (`fx, fy`), magnetic snap guides with hysteresis, binary-search type fit, pixel-exact export parity.
- **Moves 1:1:** Photo focal pan, selected lockup drag, corner/edge resize handle.
- **Springs:** Aspect-ratio artboard morph, post-release settle onto magnetic detents, subtle card growth on insertion.
- **Auto-repairs:** Clamps lockups inside safe margins, keeps focal point centered on the subject across crops, deepens scrims behind text automatically.
- **At rest:** Pure artwork on a calm studio mat; burnished selection frame and anchored floating micro-toolbar appear on select and hide mid-drag.

### 4. Infinite Canvases, Spatial Boards, and Node Graphs (Tier 2)
- **Solver owns:** World-to-screen camera (`zoomAtPoint`), gentle box separation (`separateRects`), marquee selection, orthogonal or cubic edge routing, group bounding-box snaps.
- **Moves 1:1:** Grabbed node or multi-select group, marquee box, pan drag, and live port-to-port wire preview.
- **Springs:** Inertial camera glide after pan flick (`stepCameraInertia`), `fitToSelection` camera framing, sibling separation when dropping a card onto a busy cluster.
- **Auto-repairs:** Prevents unreadable card stacking, prevents zooming past legible LOD bounds (fade secondary card metadata cleanly at low zoom), clamps floating toolbars inside the viewport.
- **At rest:** Calm spatial workspace; connection ports and resize grips fade in only on proximity or selection.

### 5. Timelines, Calendars, and Sequencers (Tier 2)
- **Solver owns:** Time-to-pixel scale, hysteretic magnetic snapping (playhead, bar/hour grid, adjacent clip edges), ripple-push collision resolution (`solveTrackMove`), minimum clip duration.
- **Moves 1:1:** Dragged event/clip, trimmed start/end edge, scrubbed playhead.
- **Springs:** Neighboring clips rippling smoothly aside when a clip moves or grows; inertial horizontal scroll; smooth cursor-anchored time zoom.
- **Auto-repairs:** Zero accidental overlapping clips on exclusive tracks; soft rubber-band resistance past `t = 0` or locked neighbors; single undo restores both the moved clip and every rippled neighbor.
- **At rest:** Clean readable schedule or arrangement with trim handles revealed on edge proximity and ephemeral timecode pill shown only during drag.

### 6. Interactive Charts, Tables, and Live Data Workspaces (Tier 1–2)
- **Solver owns:** Axis scale and smart tick density, non-overlapping data labels, scrubbed range bounds, column order and normalized column weights.
- **Moves 1:1:** Scrubbed chart crosshair, dragged range brush handles, dragged table column header, dragged column divider.
- **Springs:** Bar heights, line/area control points, and reordered columns morphing smoothly via Hooke's law springs or FLIP when filters/sorts change.
- **Auto-repairs:** Automatically thins ticks and rotates or abbreviates colliding axis labels on narrow widths; guarantees contrast on chart series and hover tooltips; zero horizontal table blowouts.
- **At rest:** Crisp publication-grade chart or table; sort/resize affordances appear gently on hover/focus.

### 7. Reorderable Lists, Kanban Boards, and Split Workspaces (Tier 1)
- **Solver owns:** Ordered item IDs across columns, live insertion slot index, split-pane ratios with shut-threshold collapse (`moveSeam`).
- **Moves 1:1:** Lifted card (subtle elevation shadow + optional 1–2 deg velocity tilt) following the pointer directly with zero lag.
- **Springs:** Destination gap opening smoothly, siblings shifting via FLIP, velocity-projected settle when flicking a card into a column or dismissing a drawer.
- **Auto-repairs:** Rubber-band limits at top/bottom of lists; preserves scroll position during reorder; cancelling mid-drag restores exact source column and index.
- **At rest:** Clean, scannable cards and panes without permanent drag-handle clutter.

### 8. Scrubbers, Sliders, Dials, and Direct Micro-Controls (Tier 1)
- **Solver owns:** Value-to-track mapping, precision scaling (pulling pointer orthogonally away increases precision like Procreate/Figma/Logic), hysteretic detents at natural anchors (`0`, `50%`, `100%`, `1:1`).
- **Moves 1:1:** Thumb, fill bar, or scrubbed numeric readout tracking pointer delta directly.
- **Springs:** Soft rubber-band stretch past track ends with spring-back on release; crisp detent tick on anchor lock.
- **Auto-repairs:** Clamps pasted/typed out-of-range numbers gracefully instead of rejecting or flashing red error boxes; supports `Arrow` / `Shift+Arrow` and double-click to reset to default.
- **At rest:** Quiet, tactile control with no noisy tick marks until active.

---

## Part 2. Five Implementation Stack Adapters

Never fight the host framework. Keep the pure solver identical across every stack, and apply the stack's zero-overhead fast path for active drags and springs.

### 1. Vanilla DOM + CSS
- **Fast drag path:** Capture on `window` via `watchDrag` (`AbortController`). Write `el.style.transform = translate3d(dx, dy, 0)` or CSS custom properties (`--drag-x`, `--drag-y`) batched inside one `requestAnimationFrame`.
- **Springs & morphs:** Use 18-stop `linear(...)` WAAPI `flipMorph` for DOM layout changes and `stepSprings` for dense overlays.
- **Responsive parity:** Use `container-type: size` and `cqw` / `cqh` units so artboards scale identically at any size.

### 2. React / Next.js / Vue / Svelte
- **The golden rule:** **Zero reactive state commits on `pointermove`.** Calling `setState` / mutating reactive state on every pointer frame re-renders component subtrees and causes 20+ ms frame drops.
- **Fast drag path:** Store live gesture state in a `useRef` (React), plain closure object (Vue/Svelte), or non-reactive store slice. During `pointermove`, run the pure solver and write `ref.current.style.transform` (or MotionValues / Svelte `tweened`/`spring` bound to transform-only wrappers) directly.
- **Commit once:** On `pointerup`, commit the final solved semantic document to React/Vue/Svelte state once (pushing one history entry), then run FLIP (`useLayoutEffect` / `tick()`) to settle displaced siblings cleanly.
- **Verify:** Profile with React DevTools or Performance trace during a 2-second drag and confirm 0 component re-renders while moving.

### 3. Canvas 2D / WebGL / Pixi / Konva / Three.js
- **DPR & world coords:** Size backing store to `Math.round(cssW * dpr)` and transform once by `dpr` + `Camera`. Always hit-test in world coordinates via `screenToWorld`.
- **Dirty-flag idle sleep:** Drive rendering through a single `ensureLoop()` scheduler. Run `stepSprings` and `stepCameraInertia` per frame; when both return `false` and no drag is active, cancel `rAF` so idle CPU drops to 0%.
- **Accessibility bridge:** Maintain a lightweight hidden/visually-integrated semantic DOM layer (focusable buttons, `aria-live="polite"` announcements, keyboard arrow handlers) synced to the canvas model so keyboard and screen-reader users have full parity.

### 4. SwiftUI / UIKit (iOS & macOS)
- **Fast drag path:** Drive active translation directly from `DragGesture` / `UIPanGestureRecognizer` into an `@GestureState` or layer transform with `rubberBand` applied at soft limits.
- **Velocity-preserving spring:** Convert gesture `predictedEndTranslation` or `velocity` into `.interactiveSpring(response: 0.28, dampingFraction: 0.86)` or `UISpringTimingParameters(mass: 1, stiffness: 210, damping: 25, initialVelocity: v)`.
- **Landmarks & haptics:** Use `matchedGeometryEffect` for cross-layout landmark morphs, pair hysteretic detents with `UIImpactFeedbackGenerator(style: .light)`, and honor `@Environment(\.accessibilityReduceMotion)`.

### 5. React Native (Reanimated + Gesture Handler) & Flutter
- **React Native:** Run gesture handlers (`Gesture.Pan()`, `Gesture.Pinch()`) and pure solver math inside Reanimated worklets (`'worklet'`) on the UI thread, never across the JS bridge per frame. Settle via `withSpring(target, { velocity, stiffness: 210, damping: 25 })` and commit back to JS state via `runOnJS` only on `onEnd`. Trigger `Haptics.impactAsync(Light)` on detent lock.
- **Flutter:** Drive active drags through `ValueNotifier` + `Transform.translate` inside `RepaintBoundary` so the widget tree does not rebuild per pointer event. Hand `DragEndDetails.velocity` straight into `SpringSimulation(SpringDescription(mass: 1, stiffness: 210, damping: 25), start, target, velocity)` on an `AnimationController`, and honor `MediaQuery.disableAnimationsOf(context)`.
