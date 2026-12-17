---
name: bloom
description: Build, upgrade, or audit any fluid direct-manipulation interface to the Bloom standard. Works across websites, spreads, graphics/slides, infinite canvases, node graphs, timelines, calendars, interactive charts, kanban boards, split workspaces, scrubbers, and native mobile/desktop gesture surfaces. Covers pure constraint solvers, velocity-preserving springs, rubber-band limits, hysteretic magnetic detents, cursor-anchored zoom, landmark FLIP morphing, zero-chrome-at-rest craft, contrast/scrim auto-repair, framework zero-rerender drag adapters, optional foley/haptics, coalesced history, typed AI ops, and automated INP/CLS/60fps proof gates. Trigger whenever building or fixing any interactive surface that should feel effortless, endlessly customizable, physically alive, and impossible to break.
triggers:
  - bloom
  - bloom standard
  - bloom skill
  - fluid ui
  - tactile ui
  - fluid canvas editor
  - fluid editor
  - canvas editor
  - website builder
  - spread editor
  - graphics studio
  - design editor
  - infinite canvas
  - spatial canvas
  - node graph
  - timeline editor
  - calendar drag
  - kanban board
  - interactive chart
  - block editor
  - drag and drop
  - direct manipulation
  - live reflow
  - spring physics
  - rubber band
  - impossible to break
  - make the editor feel fluid
  - make it feel fluid
  - make it feel alive
  - feels stiff
  - feels janky
tags:
  - direct-manipulation
  - fluid-ui
  - canvas
  - editor
  - constraint-solver
  - spring-physics
  - flip
  - motion
  - sound-design
  - design-engineering
---

# Bloom

Bloom is a universal engineering and craft standard for fluid, direct-manipulation interfaces. It applies wherever a person touches, drags, scrubs, zooms, resizes, reorders, drops, recolors, or edits live work: reorderable lists, kanban boards, calendars, timelines, interactive charts, spatial canvases, node graphs, block documents, website builders, spread studios, graphic editors, and native mobile or desktop gesture surfaces.

Four promises hold together at once:

1. **Zero effort to a credible result.** Intent goes in; a well-set result comes out on frame one, with zero setup ceremony.
2. **Endless customization without locked doors.** Every preset is a mutable seed recipe. Every property stays editable afterward.
3. **Impossible to break, hard to make ugly.** A pure constraint solver sits between the hand and the renderer, repairing collisions, illegibility, overlap, and out-of-bounds geometry rather than scolding.
4. **Tactile, living craft.** Real velocity-preserving spring physics, rubber-band limits, directional light, honest materials, optional foley or haptics, and chrome that disappears at rest.

Bloom is not a single aesthetic skin or a single framework. It adapts to the host product's visual world (daylight paper, gallery stone, darkroom cinema, crisp Swiss utility, or playful sandbox) and runs across Vanilla DOM, React/Vue/Svelte, Canvas 2D/WebGL, SwiftUI/UIKit, React Native Reanimated, and Flutter.

## Choose Your Adoption Scope

Scale Bloom to the surface you are building so lean tools stay lean and full studios stay airtight:

| Tier | Fits | Apply | Keep Light / Optional |
|---|---|---|---|
| **Tier 1: Tactile Surface** | Reorderable list, kanban, calendar drag, scrubber, split pane, interactive chart, mobile card stack | Pure state/bounds solver, 1:1 drag + rubber-band limits, velocity-preserving spring settle, zero framework re-render per move, `CLS = 0`, one-step undo, keyboard/touch parity, quiet chrome | Multi-format artboards, ambient motion, foley audio (use quiet visual detents or native haptics) |
| **Tier 2: Fluid Workspace** | Block/rich doc editor, spatial board, node graph, timeline/sequencer, data dashboard | Everything in Tier 1 + cursor-anchored zoom & inertial pan, ripple/collision solving, hysteretic magnetic detents, multi-select group transforms, coalesced history, atomic local drafts, typed AI `Op[]` patches | Multi-format export parity unless exporting |
| **Tier 3: Creative Studio** | Website builder, spread/book studio, poster/graphic/slide editor | Everything in Tiers 1–2 + normalized/container-query multi-format parity, WCAG contrast & photo-scrim auto-repair, binary-search text fit, taste-offset continuity across trim/ratio switches, pixel-accurate export parity, full material/foley atmosphere | None (all ten rules at full bar) |

## The Hard Floor

Non-negotiable BLOCK conditions. One violation stops the ship.

1. **The solver is the single authority.** Live stage, preview, server render, and exported files read the same pure semantic model and pure solver functions. Never store viewport pixels or transient drag state in the document model.
2. **Touch the thing itself.** Visible text, clips, nodes, chart ranges, frames, seams, photos, and layers are manipulated directly on the stage. Never force a permanent side inspector or modal form for something already visible on screen.
3. **The hand never eases; boundaries never feel like concrete.** Active drags track the pointer 1:1 on every frame with zero easing and zero React/framework component re-renders per `pointermove`. Soft limits yield smoothly with hyperbolic rubber-banding during drag and spring cleanly back on release.
4. **Real velocity-preserving springs and zero-jump interruption.** Release passes real pointer velocity (`v0`) into a critically damped spring (220 to 340 ms, < 4% overshoot) or Hooke's law integrator (`stiffness ~210, damping ~25`), projecting fast flicks to their natural landing slot. Interrupting an in-flight animation cancels it cleanly and captures live coordinates so nothing teleports.
5. **Instant response, silent rest.** First visual feedback within 100 ms; measured INP < 100 ms on desktop and mobile; local actions never show spinners. Once springs settle, render loops sleep at 0% idle CPU.
6. **Zero layout shift, zero clipping.** Across 390 px, 1440 px, and 200% zoom (or all supported window/device sizes): `CLS = 0`, zero unintended horizontal overflow, zero clipped labels, zero single-word crush lines, zero nested card scrollbars.
7. **Repair, do not warn.** Bad contrast, colliding clips/nodes, runaway titles, and off-stage drags are repaired automatically by the solver (luminance contrast >= 4.5:1, adaptive scrims, ripple/separation solving, binary-search text fit, bounds clamping).
8. **One-step undo everywhere.** Every conceptual edit (multi-select transforms, ripple drops, layout switches, AI patches) is one immutable history step. Undo mid-drag cancels the active drag cleanly without corrupting history.
9. **Quiet chrome, honest light, zero slop tells.** At rest, the surface looks like the finished work, not an admin wireframe. Match the host product's material world with one key light, tinted shadows (never pure `#000` or generic gray), disciplined accent use, and zero permanent drag bars, sparkle pills, decorative status dots, colored stripe borders, confetti, or narrated helper copy.
10. **Reduced motion and full input parity.** Under reduced motion, springs, ambient loops, and particles turn off cleanly while layout and warmth remain. Every drag, resize, zoom, scrub, reorder, and drop has a first-class keyboard and touch/pointer path.

## The Ten Rules

Full specifications, tier matrix, builder tests, and BLOCK lines are in [references/standard.md](references/standard.md).

| # | Rule | Concrete Bar |
|---|---|---|
| 01 | **The software does the fitting** | Smart defaults eliminate setup forms; missing facts stay omitted; seeds never lock properties. |
| 02 | **Touch the thing itself** | Inline edit, direct handles on proximity/selection, anchored floating micro-toolbar that hides mid-drag. |
| 03 | **Springs into place** | 1:1 drag + rubber-band limits; velocity-preserving spring release, flick projection, landmark FLIP, or continuous Hooke's law reflow; new items grow from their anchor. |
| 04 | **Instant answer** | Frame-1 press/pickup (< 100 ms); measured INP < 100 ms; progress for slow work lives inside the affected object. |
| 05 | **No dead ends** | Immutable coalesced history; mid-drag cancel on Escape, blur, `pointercancel`, second touch, or Undo; atomic local drafts. |
| 06 | **Everything fits** | Normalized/flow/container-query geometry holds from 390 to 1440 px and 200% zoom; `CLS = 0`; export matches live stage. |
| 07 | **Quiet chrome, honest light** | Stage is pure content at rest; directional light; hue-tinted shadows; disciplined accent; zero narration or card-in-card clutter. |
| 08 | **Tactile craft, detents, and foley** | Hysteretic magnetic detents with subtle glint/haptic feedback; earned completion cues; optional warm lowpass foley with cooldowns, pitch variation, and persistent mute. |
| 09 | **Stops you cold** | Passes the 3-second stop test and stands beside the category leader at desktop and mobile. |
| 10 | **Smooth always** | Sustained 60–120 fps on drag, zoom, scroll, morph, and live reflow; zero frames >= 20 ms; zero React/framework re-render thrashing on move; render loop sleeps when settled. |

## Build Sequence

Follow these six phases in order. Never wire pointer handlers before the pure model and solver exist.

### Phase 1. Semantic Document, Scope, and Material Brief

Pick your Adoption Scope (Tier 1, 2, or 3) and separate pure data from presentation (`model.ts`, `solve.ts`, `stage/`, `drag.ts`, `motion.ts`, `history.ts`, plus `sound.ts` / `export/` when in scope):

- Store semantic content, IDs, order, normalized coordinates/split trees/time ranges, focal points, and palette intent. Never store DOM nodes, pixel rects from one viewport, or transient drag state.
- Write down every invariant the solver preserves after any edit: inside bounds, non-overlap/ripple rules, minimum legible size, contrast floor (>= 4.5:1 body, >= 3:1 large/UI), required content guard (`canClose`), and zero layout shift.
- Write one compact **Material Brief** matching the host product's world (Daylight Studio, Gallery Stone, Darkroom/Cinema, Swiss Utility, or Living Sandbox). See [references/craft-and-atmosphere.md](references/craft-and-atmosphere.md).

### Phase 2. Pure Constraint Solver

Implement pure, platform-free solver functions unit-tested outside the UI first. Full TypeScript blueprints are in [references/solver-and-physics.md](references/solver-and-physics.md):

- **Bounds, Rubber-Band & Detents:** `rubberBand` for soft-limit stretch during drag, `snapWithHysteresis` for jitter-free magnetic guides, `carryTasteOffset` to preserve user preferences across container/trim switches.
- **Spatial & Domain Geometry:** `moveSeam` (split trees with shut-threshold merge), `solveTrackMove` (timeline/calendar ripple push), `separateRects` (spatial board/node collision avoidance), `zoomAtPoint` (cursor-anchored infinite canvas camera).
- **Multi-Format, Contrast & Typography (when applicable):** Container-query / normalized layout parity across aspect ratios and exports, WCAG contrast + tinted-shadow + adaptive photo-scrim repair, exact binary-search typography auto-fit (`fitFontSize`).

### Phase 3. Direct-Manipulation Stage and Gesture Machine

Model every interaction as one discriminated-union state machine (`pending | move | groupMove | seam | margin | resize | trim | float | carry | scrub | marquee | pan | zoom`). See [references/surfaces-and-adapters.md](references/surfaces-and-adapters.md) for stack adapters (DOM, React/Vue/Svelte, Canvas/WebGL, SwiftUI, Reanimated/Flutter):

- Capture drags through one controller (`AbortController` on web; UI-thread gesture handler on native) with `3 px` mouse / `8 px` touch threshold and an 80 ms velocity ring buffer. Cancel cleanly on `Escape`, `blur`, `pointercancel`, second touch, or Undo.
- Bypass framework component re-renders on `pointermove`: write GPU transforms (`translate3d`), CSS custom properties, Canvas draws, or native UI-thread shared values directly, then commit to app state once on release.
- Keep the stage pure at rest. Reveal subtle framing and handles on proximity, focus, or selection; clamp floating micro-toolbars inside viewport bounds; hide toolbars the instant a drag begins.
- Provide full keyboard and touch parity (`Arrow` / `Shift+Arrow` nudge, `Enter` edit, `Escape` cancel/deselect, `Cmd/Ctrl+Z` undo, >= 44×44 px touch hit targets).

### Phase 4. Velocity-Preserving Springs and Living Motion

Match the motion engine to the surface:

- **Release & Flick Handoff:** Feed measured release velocity (`vx, vy`) directly into the spring integrator and project fast flicks (`projectLanding`) so gestures glide smoothly to their intended slot or boundary.
- **DOM Layout & Template Morphing (FLIP):** Snapshot outer blocks and inner landmarks before mutation, cancel in-flight animations first, and morph on an 18-stop critically damped `linear(...)` spring (260–320 ms, ~3.5% overshoot).
- **Continuous Reflow & Charts (Hooke's Law):** On typeset spreads, node graphs, timelines, and live charts, run a dt-clamped damped spring per item (`STIFF = 210, DAMP = 25`), sleeping the loop automatically once settled.
- **Camera & Format Morphing:** Inertial pan (`v *= exp(-k * dt)`), cursor-anchored zoom, and spring-morphed device/aspect frames.
- **Reduced Motion:** Gate all springs, inertia, particles, and ambient drift cleanly; layout updates land immediately.

### Phase 5. Materiality, Detents, Foley/Haptics, and Earned Detail

Adapt atmosphere to the host product. Details in [references/craft-and-atmosphere.md](references/craft-and-atmosphere.md):

- **Light & Surface:** One consistent key-light direction, hue-tinted shadows derived from the ground/ink RGB, subtle top specular highlight on lifted surfaces, zero AI-slop clichés.
- **Tactile Feedback:** Crisp hairline guides and ephemeral drag readouts that fade after release. On mobile/desktop native, pair magnetic detents with light native haptics. On expressive studios, optionally route lowpass-warmed foley (`5.4 kHz`, per-cue cooldowns, ±2.5% pitch variation, persistent mute, silent when hidden/calm). On quiet utility tools, keep audio off by default.
- **Earned Moments:** Tie subtle cues to real physical events (detent glint, neighbor ripple settle, luminous publish sweep). Never use confetti, cartoon props, or blocking celebration modals.

### Phase 6. History, Drafts, Typed AI Ops, and Automated Proof

- **History:** Immutable snapshots, typing grouped per field (~1.2 s), drag/hover previews excluded, single commit on release (including multi-select and ripple drops), undo toast on destructive removal, orphan popovers auto-closed.
- **Drafts:** Atomic persistence without login walls, schema validation on load, conflict preservation.
- **AI Inside the Solver:** AI helpers emit typed `Op[]` patches, never raw HTML/CSS or unchecked mutations, passed through the exact same pure solver, previewed live with a before/after summary, and committed as one undo step on Keep.
- **Automated Verification:** Run the stress suite in [references/abuse-test.md](references/abuse-test.md) and, for web builds, `scripts/bloom-audit.mjs` to measure real INP, CLS, overflow (390/1440/200%), keyboard focus, and reduced motion. Visually inspect desktop and mobile captures before shipping.

## Architecture at a Glance

| Layer | Owns | Never Does |
|---|---|---|
| `model.ts` | Semantic document, IDs, order, normalized coords/ranges, validation | Hold DOM nodes, viewport pixels, or active drag state |
| `solve.ts` | Bounds, rubber-band, hysteretic detents, ripple/separation, seams, taste offsets, contrast/scrim, text fit | Read the DOM, run async work, mutate input state |
| `stage/` | Live DOM/Canvas/Native rendering, proximity handles, guides, ghosts, focus order | Invent geometry outside the solver |
| `drag.ts` | Gesture state machine, velocity buffer, pointer capture, thresholds, cancel, commit | Re-render framework trees or push history on `pointermove` |
| `motion.ts` | Velocity-preserving springs, 18-stop `linear(...)` FLIP, inertial camera, interruption handling, idle sleep | Ease an active drag or spin `rAF` while idle |
| `sound.ts` | Optional lowpass-warmed foley / native haptics, cooldowns, pitch variation, persistent mute | Play harsh beeps, block gestures, ignore mute/hidden/calm |
| `history.ts` | Immutable snapshots, field coalescing, mid-drag undo cancel, atomic drafts | Lose typed work or leave orphan panels open |

## Kill on Sight

- Permanent inspector sidebars or modal forms required to edit something already visible on the stage.
- Permanent `[::]` drag chrome plastered over every block at rest.
- Easing, lag, or React/framework component re-renders on `pointermove`.
- Hard concrete boundary walls during drag where smooth rubber-banding belongs, or jittery snap lines without hysteresis.
- Jumps when a rapid gesture interrupts an in-flight animation, or zoom that drifts away from the cursor.
- Raw pixel coordinates that shatter across screen widths, aspect ratios, or 200% zoom.
- Warning banners for bad contrast, overlaps, or long text instead of automatic solver repair.
- Measured INP >= 100 ms, CLS > 0, idle `rAF` CPU burn, or spinners for local interactions.
- Neutral `rgba(0,0,0,.2)` shadows, pure `#000` ink, competing accents, or AI-slop tells (italic accent words in roman headings, all-caps tracked eyebrows everywhere, sparkle pills, colored stripe borders, decorative pulsing dots, narrated helper copy).
- Unchecked claims passed off as verified.

## Review Verdict Format

```text
Bloom: PASS | BLOCK (Scope: Tier 1 | Tier 2 | Tier 3)

Promises
- Zero effort to credible result: PASS | BLOCK (evidence)
- Endless customization: PASS | BLOCK (evidence)
- Impossible to break / auto-repair: PASS | BLOCK (evidence)
- Tactile, living craft: PASS | BLOCK (still + stop test)

Ten Rules
01. Software does the fitting: PASS | BLOCK (file or frame)
02. Touch the thing itself: PASS | BLOCK (file or frame)
03. Springs into place: PASS | BLOCK (velocity/trace/frame)
04. Instant answer: PASS | BLOCK (measured INP ms)
05. No dead ends: PASS | BLOCK (undo + mid-drag cancel evidence)
06. Everything fits: PASS | BLOCK (390 / 1440 / 200% zoom shots, CLS)
07. Quiet chrome, honest light: PASS | BLOCK (accent, shadows, resting still)
08. Tactile craft, detents, and foley: PASS | BLOCK (detent/completion cue, audio/haptics spec)
09. Stops you cold: PASS | BLOCK (still + category-leader comparison)
10. Smooth always: PASS | BLOCK (frame trace, zero move rerenders, idle sleep)

Abuse suite: N passed, N failed, N not run
Unchecked work: (explicit list, or None)
```

## References and Tools

- [references/standard.md](references/standard.md): formal definitions of all ten rules, Tier 1–3 scope matrix, universal invariants, gesture state machine contract, and BLOCK criteria.
- [references/solver-and-physics.md](references/solver-and-physics.md): 14 production TypeScript blueprints: velocity-tracking `AbortController` drag, hyperbolic rubber-band limits, velocity-preserving springs & flick projection, hysteretic magnetic detents, cursor-anchored zoom & inertial pan, timeline ripple solver, spatial node separation, split-tree seam solving, Hooke's law continuous reflow, 18-stop `linear(...)` landmark FLIP, contrast/scrim repair, binary-search text fit, foley audio, and typed AI ops.
- [references/surfaces-and-adapters.md](references/surfaces-and-adapters.md): concrete Bloom recipes for 8 surface archetypes (documents, websites, graphics/slides, infinite canvases/node graphs, timelines/calendars, live charts/data, lists/kanban/splits, scrubbers/controls) and 5 stacks (Vanilla DOM, React/Vue/Svelte, Canvas/WebGL, SwiftUI/UIKit, React Native/Flutter).
- [references/craft-and-atmosphere.md](references/craft-and-atmosphere.md): five material worlds (Daylight Studio, Gallery Stone, Darkroom/Cinema, Swiss Utility, Living Sandbox), chrome discipline, foley/haptics calibration, earned details, and the stop test.
- [references/abuse-test.md](references/abuse-test.md): 48 worst-case stress tests covering physics, spatial zoom, ripple, multi-select, framework render isolation, INP/CLS/frame traces, and accessibility.
- [scripts/bloom-audit.mjs](scripts/bloom-audit.mjs): automated Chromium audit CLI checking INP, CLS, overflow (390/1440/200%), focus visibility, reduced motion, and visual-tell hygiene.
