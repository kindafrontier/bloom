---
name: bloom
description: Build, upgrade, or audit fluid canvas editors and direct-manipulation interfaces to the Bloom standard. Covers pure constraint solvers, continuous spring physics, landmark-level FLIP morphing, zero-chrome-at-rest direct manipulation, container-query multi-format artboards, contrast and scrim auto-repair, studio foley audio, coalesced history, typed AI ops, and automated INP/CLS/60fps proof gates. Trigger when building or fixing website builders, spread or document studios, graphic or slide editors, visual canvas tools, drag-and-drop reflow, or any interface that must be effortless, endlessly customizable, tactile, and impossible to break.
triggers:
  - bloom
  - bloom standard
  - bloom skill
  - fluid canvas editor
  - fluid editor
  - canvas editor
  - website builder
  - spread editor
  - graphics studio
  - design editor
  - direct manipulation
  - live reflow
  - impossible to break
  - make the editor feel fluid
  - make the editor feel alive
  - feels stiff
  - feels janky
tags:
  - canvas
  - editor
  - direct-manipulation
  - constraint-solver
  - spring-physics
  - flip
  - motion
  - sound-design
  - design-engineering
---

# Bloom

Bloom is an engineering and craft standard for direct-manipulation interfaces: website builders, spread and book studios, graphic and poster editors, deck builders, and any surface where a person drags, resizes, reorders, drops, recolors, or edits directly on the live work.

Four promises hold together at once:

1. **Zero effort to a credible result.** Intent goes in; a well-set layout comes out on the first frame, with zero setup ceremony.
2. **Endless customization without locked doors.** Every preset is a seed recipe. Every property stays editable afterward.
3. **Impossible to break, hard to make ugly.** A pure constraint solver sits between the hand and the renderer, repairing illegibility, collisions, and out-of-bounds geometry rather than scolding.
4. **Tactile, living craft.** Real spring physics, directional light, honest materials, quiet foley audio, and chrome that disappears at rest.

Bloom is not a single aesthetic skin. It adapts to the host product's visual world (daylight rag paper, warm studio timber, crisp gallery stone, dark cinema suite) while refusing sterile gray wireframes, permanent inspector walls, laggy drags, and AI-generated clutter.

## The Hard Floor

Non-negotiable BLOCK conditions. One violation stops the ship.

1. **The solver is the single authority.** Editor preview, live stage, server render, and exported files (HTML, SVG, PNG, PDF) read the same pure semantic document and the same pure solver functions. Never store raw viewport pixels or DOM rects in the document model.
2. **Touch the thing itself.** Visible text, frames, margins, seams, photos, and layers are edited directly on the stage. Never force a permanent side inspector or modal form for something already visible on the canvas.
3. **The hand never eases.** During an active pointer drag, the moving object and its snap guides track the pointer 1:1 on every frame with zero easing and zero React/framework state commits per `pointermove`.
4. **Real springs on release and continuous reflow.** Layout settles in 220 to 340 ms on a critically damped spring (under 4% overshoot) or continuous Hooke's law integrator (`stiffness ~210, damping ~25`). Interrupting an in-flight animation cancels it cleanly and captures its live visual rect so nothing jumps.
5. **Instant response.** Every tap, key, and drop shows visible feedback within 100 ms. Real measured INP stays under 100 ms on desktop and throttled mobile. Local work never shows a spinner.
6. **Zero layout shift, zero clipping.** Across 390 px, 1440 px, and 200% zoom: `CLS = 0`, zero horizontal overflow, zero clipped text, zero single-word crush lines, zero scrollbars inside cards.
7. **Repair, do not warn.** Bad brand colors, white-on-light text, runaway titles, colliding boxes, and off-stage drags are repaired automatically by the solver (luminance contrast >= 4.5:1, adaptive photo scrims, exact binary-search text fit, bounds clamping).
8. **One-step undo everywhere.** Every conceptual edit (including multi-item drops, layout switches, and AI patches) is one immutable history step. Undo mid-drag cancels the active drag cleanly without corrupting history.
9. **Quiet chrome, honest materials, zero slop tells.** At rest, the stage looks like the real finished artifact, not an admin wireframe. One accent color per surface, directional light with hue-tinted shadows (never neutral gray or pure `#000`), and zero permanent drag bars, decorative status dots, sparkle pills, colored stripe borders, confetti, or narrated helper copy.
10. **Reduced motion and full keyboard parity.** Under `prefers-reduced-motion: reduce`, transforms, springs, ambient loops, and particles turn off cleanly while layout and warmth remain. Every drag, resize, reorder, and drop has a first-class keyboard and touch path.

## The Ten Rules

Full specifications, builder tests, and BLOCK lines are in [references/standard.md](references/standard.md).

| # | Rule | Concrete Bar |
|---|---|---|
| 01 | **The software does the fitting** | Smart defaults eliminate setup forms; missing facts stay omitted; seeds never lock properties. |
| 02 | **Touch the thing itself** | Inline text edit, direct handles on proximity/selection, anchored floating micro-toolbar that hides mid-drag. |
| 03 | **Springs into place** | 1:1 tracking under the pointer; critically damped FLIP (`linear(...)`) or Hooke's law spring glide on reflow and settle; new arrivals grow from their anchor. |
| 04 | **Instant answer** | Visible press/pickup in frame 1; measured INP < 100 ms; progress for slow work lives inside the object. |
| 05 | **No dead ends** | Immutable coalesced history; mid-drag cancel on Escape, blur, `pointercancel`, second touch, or Undo; atomic local drafts. |
| 06 | **Everything fits** | Normalized/flow/container-query geometry holds from 390 to 1440 px and 200% zoom; `CLS = 0`; published pages work without JS where applicable. |
| 07 | **Quiet chrome, honest light** | Stage is pure content at rest; directional light; hue-tinted shadows; one accent; zero interface narration or card-in-card wireframe clutter. |
| 08 | **Tactile craft and foley** | Quiet, rate-limited, pitch-varied foley audio with lowpass warmth and persistent mute; earned micro-responses (magnetic detent glint, luminous publish sweep, soft settling motes) matched to the material. |
| 09 | **Stops you cold** | Passes the 3-second stop test and beats the category leader side-by-side at 390 and 1440 px. |
| 10 | **Smooth always** | Sustained 60 fps on drag, scroll, morph, and live reflow; zero frames >= 20 ms during core gestures; transform/opacity/canvas only. |

## Build Sequence

Follow these six phases in order. Do not build canvas event handlers before the pure document model and solver exist.

### Phase 1. Semantic Document and Invariants

Separate pure data from presentation in dedicated files (`model.ts`, `solve.ts`, `stage/`, `drag.ts`, `motion.ts`, `sound.ts`, `history.ts`, `export/`):

- Store semantic content, IDs, order, normalized frames or split trees (`Split | Zone` + `Float`), focal points (`fx, fy` in 0..100%), and palette intent. Never store DOM references, pixel rectangles from one screen width, or active drag state.
- Write down every invariant the solver must preserve after any edit: inside bounds, minimum legible size, contrast floor (>= 4.5:1 body, >= 3:1 large/UI), non-empty required content (`isLastRequired` guard), valid export, and zero layout shift.
- Define the product's **Material Brief** in one compact block (light angle, ground/paper/ink tokens, shadow tint RGB, single accent, surface texture, ambient motion budget, and foley sound map). See [references/craft-and-atmosphere.md](references/craft-and-atmosphere.md).

### Phase 2. Pure Constraint Solver

Implement pure, DOM-free solver functions tested in Node before wiring any UI. Full TypeScript blueprints are in [references/solver-and-physics.md](references/solver-and-physics.md):

- **Geometry and Bands:** `constrain`, `harmonize(prev, next, cause)`, `snapAxis`, `makeRoom`, and `moveSeam` (dragging a seam past its shut threshold cleanly merges the collapsed pane while protecting the last required content block).
- **Taste Offsets:** When layout changes (trim, aspect ratio, column count), measure how far the user's chosen value sat from the prior ideal, carry that offset to the new frame, and clamp into the new legal band.
- **Multi-Format Resolution:** Use CSS container queries (`container-type: size`) and normalized coordinates so one semantic design drives 1:1, 4:5, 9:16, 16:9, mobile/desktop viewports, and Canvas 2D / SVG export identically.
- **Color, Shadow, and Scrim Repair:** Resolve raw user hex inputs via WCAG relative luminance and perceptual chroma clamping. Return repaired accent, ink-on-accent, hue-tinted shadow channels, and an adaptive scrim opacity for text over photography.
- **Exact Typography Auto-Fit:** Measure actual rendered overflow or Canvas 2D `measureText` via binary search to pick the largest legal font size within `[min, max]` that fits the container without clipping or orphaned one-word crushes.

### Phase 3. Direct-Manipulation Stage and Gesture Machine

Model every interaction as a single discriminated-union state machine (`pending | move | seam | margin | resize | float | carry | scrub | pan`):

- Capture pointer drags on `window` with one `AbortController` (3 px threshold for mouse, 8 px for touch). Cancel cleanly on `Escape`, `blur`, `pointercancel`, or a second touch.
- Set `touch-action: none` only on grips, handles, and interactive artboards so page scrolling stays natural.
- Keep the stage clean at rest. Reveal a crisp selection frame (e.g., 1.5 px brass or accent ink) and corner/edge handles on proximity, focus, or selection. Anchor floating micro-toolbars cleanly beside the object, clamped to viewport bounds, and hide them immediately when a drag starts.
- Preview drops live inside the real layout: hovering a photo over a text block previews left or right placement based on pointer position while keeping every word intact; dragging a section opens the live seam and moves a GPU-composited `translate3d` badge at 60 fps.
- Provide full keyboard equivalence: arrow keys nudge 1 step, `Shift + Arrow` nudges 5 steps, `Enter` opens/edits, `Escape` cancels/deselects, `Cmd/Ctrl + Z` undoes.

### Phase 4. Spring Physics and Living Motion

Match the motion engine to the surface:

- **DOM Layout and Template Morphing (FLIP):** Snapshot both outer sections and inner landmarks (hero image, headline block, figures, columns) immediately before the DOM write. Cancel active animations on those nodes first so rapid interruptions never jump. Animate from old rect to new rect using an 18-stop critically damped `linear(...)` spring curve (~3.5% overshoot, 260 to 320 ms). Unfold inserted blocks with a subtle `clip-path` + scale bloom.
- **Continuous Canvas Reflow (Hooke's Law):** On high-density stages (typeset spreads, node graphs, dense boards), run a dt-clamped semi-implicit Euler spring per word or item (`STIFF = 210, DAMP = 25`). Recompute target positions on every pointer move while elements smoothly glide to their new destinations at 60 fps.
- **Device & Format Morphing:** Animate frame width, radius, and shadow on a shared spring when switching Desktop <-> Phone or aspect ratios, keeping controls steady.
- **Reduced Motion:** Gate every spring, particle, and ambient drift on `prefers-reduced-motion: reduce` (plus any explicit calm-mode toggle). Layout updates land instantaneously; visual warmth stays intact.

### Phase 5. Materiality, Foley Audio, and Earned Detail

Beauty is engineered, not bolted on. Details in [references/craft-and-atmosphere.md](references/craft-and-atmosphere.md):

- **Light & Surface:** One consistent key-light direction across the stage. Derive shadows from surface/ink RGB (`rgb(var(--shadow-rgb) / alpha)`), add a fine top-edge specular highlight on elevated controls, and use subtle tactile grain (<= 5% opacity) where it fits the material.
- **Studio Foley Audio:** Route synthesized or recorded foley (`lift`, `tick`, `plop`, `paper`, `chime`, `pick`, `publish`) through a master gain + 5.4 kHz lowpass warmth filter. Enforce per-sound cooldown intervals (90 to 650 ms), apply ±2.5% pitch and gain micro-variation so repeated detents feel physical, cycle round-robin samples for paper/steps, persist mute in `localStorage`, and silence automatically when `document.hidden`, before `userActivation`, or under reduced motion.
- **Earned Completion Moments:** Tie subtle physical feedback to real moments (magnetic detent glint, luminous edge sweep on publish, tiny settling particles on drop). Never use loud confetti, cartoon illustrations, or blocking celebration modals.

### Phase 6. History, Drafts, Typed AI Ops, and Automated Proof

- **History:** Immutable snapshots, typing grouped per active field within ~1.2 s, drag/hover previews excluded, single commit on release, undo toast on destructive removal, floating toolbar closes automatically if its target disappears.
- **Drafts:** Save drafts atomically to local storage without login walls; validate on load so corrupt storage falls back cleanly; on sync conflict, preserve both copies.
- **AI Inside the Solver:** AI helpers return typed `Op[]` patches, never raw HTML/CSS or unchecked DOM mutations. Every AI op passes through the exact same solver, renders a live canvas preview with a before/after diff list, and offers Keep (one undo step) or Discard.
- **Automated Verification:** Run the abuse suite in [references/abuse-test.md](references/abuse-test.md) and the bundled audit script (`scripts/bloom-audit.mjs`) before showing or shipping. Measure real INP, CLS, frame timing, overflow at 390/1440/200% zoom, keyboard flow, and reduced motion. Visually inspect desktop and mobile screenshots of every state.

## Architecture at a Glance

| Layer | Owns | Never Does |
|---|---|---|
| `model.ts` | Semantic document, IDs, order, normalized frames, validation | Hold DOM nodes, viewport pixels, or drag state |
| `solve.ts` | Bounds, bands, detents, taste offsets, seam merge, contrast/scrim repair, binary-search text fit | Read the DOM, run async work, mutate input state |
| `stage/` | Live DOM/Canvas rendering, proximity/brass handles, ghosts, guides, focus order | Invent geometry outside the solver |
| `drag.ts` | Gesture state machine, `window` pointer capture via `AbortController`, thresholds, cancel, commit | Commit framework state or history on `pointermove` |
| `motion.ts` | 18-stop `linear(...)` landmark FLIP, Hooke's law spring loop, interruption handling, reduced-motion gate | Ease an active drag |
| `sound.ts` | Lowpass-warmed foley engine, per-cue cooldowns, pitch variation, persistent mute | Play harsh beeps, block gestures, ignore mute/hidden/calm |
| `history.ts` | Immutable snapshots, field coalescing, mid-drag undo cancel, atomic drafts | Lose typed work or leave orphan panels open |

## Kill on Sight

- Permanent right-hand inspector rails or modals required to edit visible canvas text or layout.
- Permanent `[::]` drag chrome plastered across every section at rest, turning a live page into a card wireframe.
- Easing, lag, or framework state thrashing during an active pointer drag.
- Jumps when a rapid gesture interrupts an in-flight animation.
- Raw pixel coordinates that shatter on mobile or at 200% zoom.
- Warning banners for bad contrast or long text instead of automatic solver repair.
- Measured INP >= 100 ms, CLS > 0, or spinners for local interactions.
- Flat `#ffffff` walls, neutral `rgba(0,0,0,.2)` shadows, pure `#000` ink, or a second competing accent color.
- AI-slop tells: italic accent words inside roman headings, all-caps tracked eyebrows everywhere, floating sparkle pills, colored stripe borders, decorative status dots, narrated helper text, or gimmicky filler widgets.
- Unchecked claims passed off as verified.

## Review Verdict Format

```text
Bloom: PASS | BLOCK

Promises
- Zero effort to credible result: PASS | BLOCK (evidence)
- Endless customization: PASS | BLOCK (evidence)
- Impossible to break / auto-repair: PASS | BLOCK (evidence)
- Tactile, living craft: PASS | BLOCK (hero still + stop test)

Ten Rules
01. Software does the fitting: PASS | BLOCK (file or frame)
02. Touch the thing itself: PASS | BLOCK (file or frame)
03. Springs into place: PASS | BLOCK (trace or video frame)
04. Instant answer: PASS | BLOCK (measured INP ms)
05. No dead ends: PASS | BLOCK (undo + mid-drag cancel evidence)
06. Everything fits: PASS | BLOCK (390 / 1440 / 200% zoom shots, CLS)
07. Quiet chrome, honest light: PASS | BLOCK (accent count, shadow check, still)
08. Tactile craft and foley: PASS | BLOCK (completion frame, audio spec)
09. Stops you cold: PASS | BLOCK (still + category-leader comparison)
10. Smooth always: PASS | BLOCK (frame trace, max frame ms)

Abuse suite: N passed, N failed, N not run
Unchecked work: (explicit list, or None)
```

## References and Tools

- [references/standard.md](references/standard.md): formal definitions of all ten rules, canvas invariants, gesture state machine spec, and BLOCK criteria.
- [references/solver-and-physics.md](references/solver-and-physics.md): production TypeScript blueprints for pointer drag, split-tree seam solving, Hooke's law continuous springs, landmark FLIP, magnetic snap, container-query multi-format artboards, OKLCH/WCAG contrast + scrim repair, binary-search text fit, studio foley audio, history, and typed AI ops.
- [references/craft-and-atmosphere.md](references/craft-and-atmosphere.md): material and light architecture across any aesthetic world, direct-manipulation chrome discipline, foley design, earned micro-wonders, and the stop test.
- [references/abuse-test.md](references/abuse-test.md): 40 worst-case stress tests, INP/CLS/frame-trace measurement recipe, and release checklist.
- [scripts/bloom-audit.mjs](scripts/bloom-audit.mjs): automated Chromium audit CLI checking INP, CLS, overflow (390/1440/200%), focus visibility, reduced motion, and visual-tell hygiene.
