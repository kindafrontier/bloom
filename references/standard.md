# Bloom Standard

Formal definitions, canvas invariants, gesture state machine contract, builder tests, and BLOCK conditions behind `SKILL.md`.

## 1. The Tension Bloom Resolves

Every visual editor pulls between three goals:

1. **Zero effort to a credible result.** The person opens the tool, states intent (or touches a seed), and sees finished-grade work immediately.
2. **Endless customization.** Every seed is a mutable recipe; no door locks after picking a starting point.
3. **Impossible to break, hard to make ugly.** No normal gesture ends in overlap, clipping, low contrast, lost content, broken mobile layout, or un-undoable damage.

A template gallery achieves #1 by killing #2. A freeform pixel canvas achieves #2 by killing #3. Bloom resolves the conflict by putting a **pure constraint solver** between the person's hand and the rendered surface, paired with tactile physics and quiet chrome so the surface feels crafted rather than guarded.

## 2. Formal Canvas Invariants

Every edit (pointer drag, inline typing, layout switch, format switch, undo, or AI patch) must preserve these invariants:

| Invariant | Exact Requirement |
|---|---|
| **Single authority** | Editor stage, live preview, published page, and exported files (PNG/SVG/PDF/HTML) consume the exact same semantic model and pure solver. |
| **Normalized geometry** | Layout stores semantic order, split ratios (`0..1`), or normalized percentages (`0..100`), never raw pixel rectangles bound to one viewport. |
| **Bounds and legibility** | Every box stays inside live bounds; resized elements enforce minimum legible width/height; typography never clips or drops below its readable floor. |
| **Required content guard** | Deleting, collapsing, or dragging away the last required content block (e.g., primary text flow) is prevented gracefully rather than leaving a blank or broken document. |
| **Contrast and scrim floor** | Body text >= 4.5:1, large display and UI controls >= 3.0:1 against their resolved surface or adaptive photo scrim. |
| **Taste-offset continuity** | User adjustments relative to the solver's default carry across layout and trim changes, clamped into the new legal band. |
| **Interruption safety** | Starting a new gesture mid-animation cancels prior animations and captures the element's live visual coordinates so nothing teleports. |
| **One-step reversibility** | Every conceptual action commits one immutable history entry. Mid-drag cancel or Undo restores the pre-drag document cleanly. |
| **Zero shell shift** | `CLS = 0` on the editor shell across load, hover, selection, panel open, device morph, and publish. |

## 3. Gesture State Machine Contract

Never scatter independent `mousedown`/`mousemove` listeners across components. Model every direct-manipulation gesture as a discriminated union:

```ts
type Gesture =
  | { kind: "pending"; targetId: string; start: Pt; pointerId: number; threshold: number; promote: () => Gesture }
  | { kind: "move"; targetId: string; grab: Pt; dropTarget: DropTarget | null }
  | { kind: "seam"; seamId: string; start: Pt; shutId: string | null }
  | { kind: "margin"; edge: "top" | "right" | "bottom" | "left"; start: Pt }
  | { kind: "resize"; targetId: string; corner: 0 | 1 | 2 | 3; startBox: Rect }
  | { kind: "float"; floatId: string; grab: Pt; outside: boolean }
  | { kind: "carry"; payload: CarryPayload; dropTarget: DropTarget | null }
  | { kind: "scrub"; prop: string; targetId: string; startX: number; from: number }
  | { kind: "pan"; start: Pt; origin: Pt }
```

State transitions:

1. **Pointer down -> `pending`**: Record pointer ID, start point, grab offset, and threshold (`3 px` mouse, `8 px` touch). Show immediate frame-1 press state (< 100 ms). Attach `window` listeners through a single `AbortController`.
2. **Cross threshold -> active gesture**: Clear accidental text selection, hide floating micro-toolbars, suppress CSS transitions on the moving node, and enter live preview.
3. **Pointer move -> preview only**: Run the pure solver and write transforms, CSS custom properties, or Canvas redraws directly (batched in `requestAnimationFrame`). Never commit to history during movement.
4. **Pointer up -> single commit**: Run final solver pass, compare against start snapshot, push one history entry if changed, trigger settle spring and subtle completion cue, and announce the result to an `aria-live="polite"` region.
5. **Cancel (`Escape`, `blur`, `pointercancel`, second touch, or `Cmd/Ctrl+Z`)**: Abort listeners immediately, revert preview styles, clear guides and ghosts, and leave history untouched.

## 4. The Ten Rules (Full Specification)

### 01. The software does the fitting
- **Requirement:** The person expresses intent; the solver determines keys, spacing, order, contrast, scrims, and responsive stacking. No setup wizard or confirmation modal when a reversible smart default works. Confirm only irreversible external effects (sending messages, moving money, deleting permanent records, publishing private data, accepting terms).
- **Builder test:** Count clicks from initial open to a credible customized result. Verify missing facts are omitted cleanly rather than fabricated. Verify every property remains editable after loading any seed.
- **BLOCK when:** A modal setup form blocks entry, a seed locks properties, or a warning forces the user to manually fix layout math the solver can compute.

### 02. Touch the thing itself
- **Requirement:** Edit text inline on the stage. Resize by grabbing the edge or corner of the object. Reorder by dragging the section or floating layer directly. Contextual controls appear in a compact floating micro-toolbar anchored near the selected object and vanish during drags.
- **Builder test:** Complete every primary edit (text, photo placement, proportion, palette, reorder) without opening a permanent side inspector. Repeat using keyboard only (`Tab`, `Enter`, `Arrow`, `Shift+Arrow`, `Escape`).
- **BLOCK when:** Visible canvas properties require a permanent inspector rail or modal form, duplicate controls disagree, or a floating toolbar remains open after its object is deleted or undone.

### 03. Springs into place
- **Requirement:** Zero easing while the hand holds the object; guides track the pointer on every frame. On release or layout morph, settle in 220 to 340 ms on a critically damped spring (< 4% overshoot) via 18-stop `linear(...)` FLIP or a Hooke's law canvas integrator (`STIFF = 210, DAMP = 25`). Inner layout landmarks morph alongside outer containers. New arrivals grow smoothly from their anchor rather than popping in dead.
- **Builder test:** Record drag, drop, layout switch, and mid-animation interruption. Inspect frames to verify 1:1 pointer tracking, smooth settle, zero jump on interruption, and instant land under `prefers-reduced-motion: reduce`.
- **BLOCK when:** Dragging lags behind the pointer, release teleports, a fade masks a jump, overshoot exceeds 4%, interruption snaps, or reduced motion still translates elements.

### 04. Instant answer
- **Requirement:** First visual response within 100 ms of every pointer down, keypress, or drop. Measured INP < 100 ms on desktop and mid-tier mobile. Local work never shows a spinner. Async work (AI patch, remote upload, font/PDF compile) renders progress inside the affected object without blocking unrelated edits.
- **Builder test:** Measure real Event Timing (`durationThreshold: 16`) across rapid clicks, drags, format switches, and undo. Verify worst-case INP < 100 ms.
- **BLOCK when:** Measured INP >= 100 ms, local actions display a loading spinner, or an overlay blocks editing during local computation.

### 05. No dead ends
- **Requirement:** One-step immutable undo and redo for every edit, with typing grouped by active field (~1.2 s window). Undo during a drag cancels the drag first. Destructive removals surface an immediate Undo action. Errors stay inline at the source, keep user input intact, and name the concrete recovery step. Local drafts persist atomically across refresh and recover cleanly from corrupt storage.
- **Builder test:** Execute drag, resize, photo drop, layout switch, stress-repair, delete, and mid-drag undo. Refresh the page and verify draft restoration. Inject malformed draft JSON and confirm clean fallback.
- **BLOCK when:** Any edit cannot be undone in one step, undo corrupts selection or leaves orphan popovers, errors erase user input, or refresh loses unsaved work.

### 06. Everything fits
- **Requirement:** Clean geometry from 390 px through 1440 px and at 200% browser zoom: zero horizontal overflow, zero clipped headings, zero one-word column crushes, zero nested card scrollbars, `CLS = 0`. Multi-format artboards keep focal points and readable type ratios across every aspect ratio and exported file.
- **Builder test:** Audit rendered DOM bounding boxes and overflow at 390 px, 1440 px, and 200% zoom with extreme copy (140-char titles, single-character labels, long unbreakable tokens). Export PNG/HTML and verify parity with the live stage.
- **BLOCK when:** Horizontal scroll appears at any target width, text clips or collides, `CLS > 0`, or exported output drifts from the stage.

### 07. Quiet chrome, honest light
- **Requirement:** At rest, the stage presents the finished work with zero permanent drag handles, zero boxed-card wireframes, and zero diagnostic clutter. Use one consistent directional key light, hue-tinted shadows derived from the surface ink, one accent color per view, and clean typography free of interface narration.
- **Builder test:** Inspect resting screenshots at desktop and mobile. Count distinct accent hues (max 1). Sample computed shadows and backgrounds for neutral gray/black leaks. Audit every visible string and cut narration, decorative badges, and redundant counts.
- **BLOCK when:** A second accent competes, shadows are flat `rgba(0,0,0,x)`, permanent drag chrome crowds the canvas at rest, or narrated helper copy / AI-slop tells remain on screen.

### 08. Tactile craft and foley
- **Requirement:** Core physical moments (pickup, magnetic detent, seam shut, drop, publish) receive subtle, earned physical feedback: crisp hairline guides, brief glint on detent, luminous edge sweep on publish, or soft settling particles matched to the surface material. Audio (when enabled) uses warm, lowpass-filtered foley with per-cue cooldowns, ±2.5% pitch/gain humanization, persistent mute, and automatic silence when hidden or under reduced motion.
- **Builder test:** Verify every core flow has a distinct, non-blocking completion cue. Test with sound muted and with `prefers-reduced-motion: reduce` to confirm zero loss of clarity. Listen to cues for harshness, clipping, or robotic repetition.
- **BLOCK when:** Core completions feel dead, cues are cartoonish (confetti, clip-art) or block the next gesture, or audio beeps harshly / ignores mute.

### 09. Stops you cold
- **Requirement:** A resting still at 1440 px and 390 px should stand shoulder to shoulder with the best craft tool in its category (Figma, Linear, Apple Freeform, Pounce Light's tactile worlds, bespoke print/web studios). Pass the 3-second stop test: a cold viewer sees the still and wants to touch it, never mistaking it for a default admin dashboard or template wireframe.
- **Builder test:** Place desktop and mobile stills beside the category leader. Identify one detail that proves genuine craft and one remaining generic detail, then fix the generic detail before shipping.
- **BLOCK when:** The screen reads as generic generated UI, carries recognizable AI-slop clichés, or lacks visual inspection of actual rendered captures.

### 10. Smooth always
- **Requirement:** Sustained 60 fps across drags, live spring reflow, layout morphs, and scrolling on laptop and throttled mobile. Zero frames >= 20 ms during core gestures. Animate transform, opacity, clip-path, or direct 2D/WebGL canvas draws only; avoid synchronous layout thrashing inside pointer loops.
- **Builder test:** Capture a performance frame trace during continuous drag, seam reflow, and layout switch. Verify zero layout thrash warnings and p95 frame time <= 16.7 ms.
- **BLOCK when:** Core gestures drop frames (>= 20 ms spikes), animate `width`/`height`/`top`/`left` on layout trees during drag, or trigger per-move DOM reflow loops.
