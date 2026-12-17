# Bloom Standard

Formal definitions, adoption scope matrix, universal invariants, gesture state machine contract, builder tests, and BLOCK conditions behind `SKILL.md`.

## 1. The Tension Bloom Resolves

Every interactive surface pulls between three goals:

1. **Zero effort to a credible result.** The person opens the tool, states intent (or touches a seed), and sees finished-grade work immediately.
2. **Endless customization.** Every seed or preset is a mutable recipe; no door locks after picking a starting point.
3. **Impossible to break, hard to make ugly.** No normal gesture ends in overlap, clipping, low contrast, lost content, broken mobile layout, jittery snapping, or un-undoable damage.

A rigid template achieves #1 by killing #2. A raw freeform canvas achieves #2 by killing #3. Bloom resolves the conflict by putting a **pure constraint solver** and **velocity-preserving spring physics** between the person's hand and the rendered surface, paired with quiet chrome so any interactive product feels effortless and crafted.

## 2. Adoption Scopes (Right-Sizing Bloom)

Apply the full Bloom standard without bloating simple tools or under-building full studios:

| Capability | Tier 1: Tactile Surface | Tier 2: Fluid Workspace | Tier 3: Creative Studio |
|---|---|---|---|
| Examples | Reorderable list, kanban, calendar drag, scrubber, split pane, live chart, mobile sheet/stack | Block doc, spatial board, node graph, timeline/sequencer, interactive dashboard | Website builder, spread/book studio, poster/graphic/slide editor |
| Pure semantic model + solver | Required | Required | Required |
| 1:1 pointer tracking + rubber-band limits | Required | Required | Required |
| Velocity-preserving springs + flick projection | Required | Required | Required |
| Zero framework re-renders per `pointermove` | Required | Required | Required |
| Interruption safety + idle loop sleep | Required | Required | Required |
| One-step undo + mid-drag cancel | Required | Required | Required |
| `CLS = 0`, INP < 100 ms, keyboard/touch parity | Required | Required | Required |
| Hysteretic magnetic detents | When snapping | Required | Required |
| Ripple / collision avoidance | When items share tracks/space | Required | Required |
| Cursor-anchored zoom & inertial pan | If zoomable | Required for spatial/timeline | If zoomable |
| Multi-select group transforms | Optional | Required | Required |
| Coalesced typing history + atomic drafts | If editable text | Required | Required |
| Typed AI `Op[]` patch preview | If AI-assisted | If AI-assisted | If AI-assisted |
| Contrast & photo-scrim auto-repair | If user chooses colors/media | If user chooses colors/media | Required |
| Multi-format parity & export parity | Not required | If exporting | Required |
| Audio foley / haptics | Native haptics or silent | Opt-in / subtle haptics | Full warm foley + mute |

## 3. Formal Universal Invariants

Every edit (pointer drag, flick, zoom, inline typing, ripple move, format switch, undo, or AI patch) must preserve these invariants:

| Invariant | Exact Requirement |
|---|---|
| **Single authority** | Live stage, preview, server render, and exported files (PNG/SVG/PDF/HTML/JSON) consume the exact same semantic model and pure solver. |
| **Normalized or domain geometry** | Store semantic order, split ratios (`0..1`), normalized coordinates (`0..100`), world units, or time ranges, never viewport-bound pixel rects. |
| **Bounds, soft limits, and legibility** | Soft bounds stretch with hyperbolic rubber-banding during drag and spring cleanly inside legal bounds on release. Resized items enforce minimum legible size; typography never clips. |
| **Collision and required-content guards** | Tracks, lists, and spatial boards resolve overlap cleanly (ripple push or gentle separation). Deleting or collapsing the last required content block is prevented gracefully. |
| **Contrast and scrim floor** | Body text >= 4.5:1, large display and UI controls >= 3.0:1 against their resolved surface or adaptive photo scrim. |
| **Taste-offset continuity** | User adjustments relative to the solver's default carry across layout, window, and trim changes, clamped into the new legal band. |
| **Velocity and interruption safety** | Release transfers real pointer velocity (`v0`) into the settle spring. Starting a new gesture mid-animation cancels prior motion and captures live coordinates so nothing teleports. |
| **One-step reversibility** | Every conceptual action (including multi-item drags, ripple pushes, and AI patches) commits one immutable history entry. Mid-drag cancel or Undo restores the exact pre-drag state. |
| **Zero shell shift & idle sleep** | `CLS = 0` across load, hover, selection, panel open, morph, and publish. Render/spring loops sleep at 0% CPU when settled. |

## 4. Universal Gesture State Machine Contract

Never scatter independent mouse, touch, and wheel listeners across components. Model every direct-manipulation gesture as a discriminated union:

```ts
export type Pt = { x: number; y: number };
export type Vel = { vx: number; vy: number }; // px/s

export type Gesture =
  | { kind: "pending"; targetId: string; start: Pt; pointerId: number; threshold: number; promote: () => Gesture }
  | { kind: "move"; targetId: string; grab: Pt; dropTarget: DropTarget | null }
  | { kind: "groupMove"; targetIds: string[]; grab: Pt; startBoxes: Map<string, Rect> }
  | { kind: "seam"; seamId: string; start: Pt; shutId: string | null }
  | { kind: "margin"; edge: "top" | "right" | "bottom" | "left"; start: Pt }
  | { kind: "resize"; targetId: string; corner: 0 | 1 | 2 | 3; startBox: Rect }
  | { kind: "trim"; itemId: string; edge: "start" | "end"; startTime: number }
  | { kind: "float"; floatId: string; grab: Pt; outside: boolean }
  | { kind: "carry"; payload: CarryPayload; dropTarget: DropTarget | null }
  | { kind: "scrub"; prop: string; targetId: string; start: Pt; from: number; precision: number }
  | { kind: "marquee"; start: Pt; current: Pt }
  | { kind: "pan"; start: Pt; origin: Pt }
  | { kind: "zoom"; anchorScreen: Pt; startZoom: number; startDist: number };
```

State transitions:

1. **Pointer down -> `pending`**: Record pointer ID, start point, grab offset, and threshold (`3 px` mouse, `8 px` touch). Show immediate frame-1 press state (< 100 ms). Attach listeners through one `AbortController` (or UI-thread gesture handler on native) and start an 80 ms velocity sample ring buffer.
2. **Cross threshold -> active gesture**: Clear accidental text selection, hide floating micro-toolbars, cancel any running animation on the grabbed object (capturing its live visual rect), suppress CSS transitions on the moving node, and enter live preview.
3. **Pointer move -> preview only**: Sample pointer velocity, run the pure solver (with rubber-band limits and hysteretic magnetic detents), and write GPU transforms, CSS custom properties, Canvas draws, or native shared values inside `requestAnimationFrame`. Never trigger framework component re-renders or commit history during movement.
4. **Pointer up -> velocity handoff + single commit**: Compute release velocity `(vx, vy)` from the last 60–80 ms, project fast flicks if crossing a slot/edge threshold, run the final solver pass, push one immutable history entry if changed, hand `(vx, vy)` to the settle spring, trigger subtle completion feedback, and announce the result to an `aria-live="polite"` region.
5. **Cancel (`Escape`, `blur`, `pointercancel`, second touch, or `Cmd/Ctrl+Z`)**: Abort listeners immediately, spring or revert preview styles cleanly to the start state, clear guides and ghosts, and leave history untouched.

## 5. The Ten Rules (Full Specification)

### 01. The software does the fitting
- **Requirement:** The person expresses intent; the solver determines spacing, order, contrast, scrims, ripple offsets, axis ticks, and responsive stacking. No setup wizard or confirmation modal when a reversible smart default works. Confirm only irreversible external effects (sending messages, moving money, deleting permanent records, publishing private data, accepting terms).
- **Builder test:** Count clicks from initial open to a credible customized result. Verify missing facts stay omitted cleanly rather than fabricated. Verify every property remains editable after loading any seed.
- **BLOCK when:** A modal setup form blocks entry, a seed locks properties, or a warning forces the user to manually fix layout math the solver can compute.

### 02. Touch the thing itself
- **Requirement:** Edit text inline on the stage. Resize by grabbing the edge or corner. Trim clips on the timeline. Scrub numeric values or chart ranges directly on the work. Contextual controls appear in a compact floating micro-toolbar anchored near the selection and vanish the instant a drag starts.
- **Builder test:** Complete every primary edit without opening a permanent side inspector. Repeat using keyboard only (`Tab`, `Enter`, `Arrow`, `Shift+Arrow`, `Escape`).
- **BLOCK when:** Visible properties require a permanent inspector rail or modal form, duplicate controls disagree, or a floating toolbar remains open after its object is deleted or undone.

### 03. Springs into place
- **Requirement:** Zero easing while the hand holds the object; guides track the pointer on every frame; soft boundaries yield smoothly with hyperbolic rubber-banding. On release, pass real pointer velocity (`v0`) into a critically damped spring (220–340 ms, < 4% overshoot) via 18-stop `linear(...)` FLIP, a Hooke's law integrator (`STIFF = 210, DAMP = 25`), or native spring physics. Project fast flicks to their natural landing slot. Inner landmarks morph alongside outer containers. New items grow smoothly from their anchor rather than popping in dead.
- **Builder test:** Record drag, fast flick, boundary pull, layout switch, and mid-animation interruption. Inspect frames to verify 1:1 tracking, rubber-band stretch, velocity handoff, zero jump on interruption, and instant land under reduced motion.
- **BLOCK when:** Dragging lags behind the pointer, hitting a bound feels like concrete where rubber-band applies, release drops velocity dead or teleports, overshoot exceeds 4%, interruption snaps, or reduced motion still translates elements.

### 04. Instant answer
- **Requirement:** First visual response within 100 ms of every pointer down, keypress, or drop. Measured INP < 100 ms on desktop and mid-tier mobile. Local work never shows a spinner. Async work (AI patch, remote upload, font/PDF compile) renders progress inside the affected object without blocking unrelated edits.
- **Builder test:** Measure real Event Timing (`durationThreshold: 16`) across rapid clicks, drags, format switches, and undo. Verify worst-case INP < 100 ms.
- **BLOCK when:** Measured INP >= 100 ms, local actions display a loading spinner, or an overlay blocks editing during local computation.

### 05. No dead ends
- **Requirement:** One-step immutable undo and redo for every conceptual edit (including multi-select moves, ripple pushes, and AI patches), with typing grouped per active field (~1.2 s window). Undo during a drag cancels the drag first. Destructive removals surface an immediate Undo action. Errors stay inline at the source, keep user input intact, and name the concrete recovery step. Local drafts persist atomically across refresh and recover cleanly from corrupt storage.
- **Builder test:** Execute drag, multi-select move, ripple drop, stress-repair, delete, and mid-drag undo. Refresh and verify draft restoration. Inject malformed draft JSON and confirm clean fallback.
- **BLOCK when:** Any edit cannot be undone in one step, undo corrupts selection or leaves orphan popovers, errors erase user input, or refresh loses unsaved work.

### 06. Everything fits
- **Requirement:** Clean geometry from 390 px through 1440 px and at 200% browser zoom (or across all native device sizes): zero horizontal overflow, zero clipped headings or chart labels, zero one-word column crushes, zero nested card scrollbars, `CLS = 0`. Multi-format artboards keep focal points and readable type ratios across every aspect ratio and exported file.
- **Builder test:** Audit rendered bounding boxes and overflow at 390 px, 1440 px, and 200% zoom with extreme copy (140-char titles, single-character labels, long unbreakable tokens). Export output and verify parity with the live stage.
- **BLOCK when:** Horizontal scroll appears at any target width, text clips or collides, `CLS > 0`, or exported output drifts from the stage.

### 07. Quiet chrome, honest light
- **Requirement:** At rest, the stage presents the finished work with zero permanent drag handles, zero boxed-card wireframes, and zero diagnostic clutter. Adapt cleanly to the host product's material world with one consistent directional key light, hue-tinted shadows derived from the surface ink, disciplined accent usage, and clean copy free of interface narration.
- **Builder test:** Inspect resting screenshots at desktop and mobile. Audit shadows and backgrounds for flat `#000` / neutral gray leaks. Audit visible strings and cut narration, decorative badges, and redundant counts.
- **BLOCK when:** Competing accents clash, shadows are flat `rgba(0,0,0,x)`, permanent drag chrome crowds the canvas at rest, or narrated helper copy / AI-slop tells remain on screen.

### 08. Tactile craft, detents, and foley
- **Requirement:** Core physical moments (pickup, hysteretic magnetic detent, seam shut, drop, publish) receive subtle, earned feedback: crisp hairline guides, brief detent glint, native haptics on mobile, luminous edge sweep on publish, or soft settling motes matched to the material. Audio foley is optional for quiet utility tools and full-craft for expressive studios; whenever audio is present, route through a warm lowpass master bus with per-cue cooldowns, ±2.5% pitch/gain humanization, persistent mute, and automatic silence when hidden or under reduced motion.
- **Builder test:** Verify detents do not jitter on boundary pixels. Verify every core flow has a non-blocking cue. Test muted and under reduced motion to confirm zero loss of clarity.
- **BLOCK when:** Snap lines flutter, cues are cartoonish (confetti, clip-art) or block the next gesture, or audio beeps harshly / ignores mute.

### 09. Stops you cold
- **Requirement:** A resting still at desktop and mobile should stand shoulder to shoulder with the best craft tool in its category (Figma, Linear, Apple Freeform, Logic, Craft, bespoke studios). Pass the 3-second stop test: a cold viewer sees the still and wants to touch it, never mistaking it for a default admin dashboard or template wireframe.
- **Builder test:** Place desktop and mobile stills beside the category leader. Identify one detail that proves genuine craft and one remaining generic detail, then fix the generic detail before shipping.
- **BLOCK when:** The screen reads as generic generated UI, carries recognizable AI-slop clichés, or lacks visual inspection of actual rendered captures.

### 10. Smooth always
- **Requirement:** Sustained 60–120 fps across drags, zoom, pan, live spring reflow, chart morphs, and scrolling on laptop and throttled mobile. Zero frames >= 20 ms during core gestures. Zero React/framework component re-renders per `pointermove`. Animate transforms, opacity, clip-path, Canvas/WebGL, or native UI-thread properties only. Render loops sleep completely at 0% CPU once motion settles.
- **Builder test:** Capture a performance frame trace during continuous drag, zoom, and reflow, plus an idle trace after settling. Verify zero layout thrash, zero per-move component re-renders, p95 frame time <= 16.7 ms, and 0 idle `rAF` callbacks.
- **BLOCK when:** Core gestures drop frames (>= 20 ms spikes), trigger React/Vue/Svelte re-renders per move, animate layout geometry during drag, or spin `rAF` endlessly while idle.
