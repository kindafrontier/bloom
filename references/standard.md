# Bloom standard

Bloom is a standard for canvas editors and direct-manipulation interfaces that feel alive. It joins two halves that are usually treated separately: a solver that keeps every result valid and well set, and a visual system of warm light, living surfaces, growing motion, natural sound, and small wonders.

This document is the reference behind `SKILL.md`. Read it when defining invariants, settling a disagreement about feel or beauty, or writing a review verdict. The beauty layer has its own reference: [beauty.md](beauty.md).

## What Bloom is

- A way of building editors where the solver keeps every result valid and good-looking, so a person can work directly on the canvas without fear of breaking the layout or making it ugly.
- A visual system of warm light, soft handmade surfaces, living motion, growth, natural sound, and small wonders. These live in tokens, resolver, motion, ambient life, sound, and tests.
- A standard that folds a product's own brand into its palette. Brand colors pass through the resolver and stay recognizable inside the warm botanical world.
- A set of ten rules scored PASS or BLOCK against evidence.

What it is not:

- A template gallery with locked doors.
- A warning that tells the person the result looks bad and leaves the fix to them.
- Free absolute positioning that breaks at the next screen width. Free position is valid only when the resolver keeps the result valid at every width.
- A storybook, cartoon, or illustration theme pasted over a product.

## The Bloom feel

Bloom is the feel and the beauty together. The beauty layer is defined in full in [beauty.md](beauty.md). In short:

- **Warm light.** One sun direction, warm whites, umber and moss tinted shadows, a soft glow on focus, a top highlight like sun on paper. Never pure black, never neutral gray.
- **Living world.** The resting screen breathes: drifting light, floating motes, a slow sway, faint parallax. Quiet, slow, paused offscreen, off under reduced motion.
- **Growth.** Everything arrives by growing: unfurl, sprout, develop, bloom. Nothing pops in dead.
- **Tactility.** Paper grain, pebble buttons, brass or timber accents, organic radii, pressed in states.
- **Botanical color.** Warm neutrals plus moss, sage, honey, terracotta, morning blue, blossom. Brand colors resolve into the world. One accent blooms at a time.
- **Natural physics.** Springs under 4 percent overshoot, curved paths, stagger, weight, soft landing.
- **Sound like the world.** Wood, paper, chime, bird, water. Quiet, high quality, mute sticks, never a beep.
- **Small wonders.** Petal ring on drop, glint on detent, leaf on delete, firefly after idling. Small, quick, off under reduced motion.
- **Quiet chrome.** The interface dissolves; the canvas is a place.
- **The stop test.** A stranger sees a still and stops. If the still could be a default admin template, it fails.

## The three promises

1. **Zero effort to a good result.** A person states intent in plain language or one gesture and sees a usable, good-looking result with no setup ceremony.
2. **Infinite customization in every way.** Every seed is a recipe. Every feature stays switchable. Every value the solver repairs can be pushed further when asked, inside a band that keeps the result good.
3. **Impossible to break, hard to make ugly.** Normal gestures cannot produce out-of-bounds, overlapping, clipped, illegible, low-contrast, lost-content, or un-undoable states. When an input would make the result ugly, the solver repairs it, steps to the nearest legal choice, or refuses the invalid input with a clear next step.

These pull against each other on purpose. A template gives promise 1 and kills promise 2. A blank canvas gives promise 2 and kills promise 3. Bloom resolves the tension by moving quality into the system: the person leads, the solver keeps every result well set.

A useful test for any feature: does it keep all three promises at once? A feature that relies on the person having taste, restraint, or patience fails Bloom.

## One gesture

A person drags a photo and drops it on a paragraph in a website editor.

1. On hover, a ghost previews the photo at the paragraph's side. The page shows the result, not a popup asking where it should go.
2. On drag, the ghost follows the pointer with no easing. Nearby sections make room before release. A guide appears only while an edge aligns.
3. On drop, the paragraph keeps its words. The photo takes the chosen side. The photo blooms into place with a small ring of petals and one quiet brush of sound. The layout settles with a short spring. A toast offers Undo.
4. On a phone, the same page uses a stacked layout. The photo does not hang off the edge or squash the paragraph.
5. Undo restores the page, the photo's old position, and any spacing in one step.
6. Ten minutes later the screen is still alive: dappled light drifts a few pixels, a hair of warmth sits on every edge, and nothing looks like a table of gray boxes.

Every part of that gesture is Bloom: direct, live, constrained, forgiving, reversible, alive, beautiful, and the same model drives editor, published page, and export.

## Vocabulary

| Term | Meaning |
|---|---|
| Intent | What the person wants: move this, make this bigger, use my brand, put this photo here. |
| Document | The semantic model the person is editing. It holds content, order, settings, IDs, and references to native data. It is not the DOM and not a screenshot. |
| Solver | Pure functions that turn intent into valid geometry and good-looking defaults. |
| Resolver | A solver stage that turns a recipe into concrete layout values for rendering, export, and preview. |
| Band | The legal range for a value, such as text size, margin width, column count, or element scale. |
| Detent | A point inside a band that pulls gently, such as equal margins, a standard trim, a center line, or a grid step. |
| Taste offset | How far a person moved a value from the solver's best value. The solver carries that offset through later layout changes and clamps it into the new band. |
| Constrain | Clamp a box or value into its bounds and minimums. |
| Live reflow | Recompute the visible layout on every relevant move so the real page shows the result before release. |
| Make room | Move only the neighbors that collide with the moving object, in vertical order, using measured heights. |
| Seed | A starting recipe loaded in one history entry. Every feature stays editable after loading. |
| Zone | A semantic region of the live canvas that can be hovered, focused, selected, and edited. |
| Handle | A small direct control on or beside the object, near the pointer when needed. |
| Ghost | A live preview of what the result will be, drawn in place during a drag or hover. |
| Settle | The short spring that carries layout from old position to new after a change. |
| Bloom | The small arrival motion for a card, tray, or object, with slight overshoot. |
| Growth | How anything arrives: unfurl from its anchor, sprout, develop, bloom into place. |
| Ambient life | One slow, quiet loop layer that keeps the resting screen breathing. |
| Small wonder | One small gift per core moment: petals, a glint, a leaf, a firefly. |
| Beauty brief | The one block defining sun, light, palette, material, life, growth, sound, and wonders. |
| Stop test | A stranger sees a still and stops. If it could be a default admin template, it fails. |
| Commit | The single history and save write that happens when a gesture or edit ends. |

## The ten rules

Each rule carries what it means on a canvas, how a builder proves it, and what counts as a BLOCK.

### 1. The software does the fitting

**On a canvas.** The person gives intent and the software works out keys, order, defaults, layout, and fit. Zero setup steps sit between intent and a usable result. Omit unknown facts instead of inventing them. A suggestion needs a source, a visible preview, and an explicit choice. Confirm only where the action sends a message, moves money, releases a child, deletes data, or accepts terms. A full-record dialog stays available where a record holds more fields than the card shows.

**Builder test.** Count the steps from intent to usable result. Justify every step. Show how a missing fact is handled. Show that loading a seed leaves every feature editable.

**BLOCK when.** A setup step, confirm, or empty form remains where a smart default could remove it. A suggestion has no source. A seed locks a feature.

### 2. Touch the thing itself

**On a canvas.** Edit in place. Tap text to type in it. Drag the object or its handles. A card blooms beside the touched zone. A dock holds the tools. One control exists once, shared by cards and trays. No sidebar inspector is required to reach a basic edit. On a phone, use one page or section at a time and bottom sheets under half the viewport.

**Builder test.** For every core edit, show the path that never leaves the object. Tab through zones and handles, open a card with Enter, close it with Escape, and return focus to the zone.

**BLOCK when.** The only way to edit visible text or geometry is a modal or a side form. The same field appears twice with different behavior. A floating panel stays open after its object is deleted or undone.

### 3. Blooms into place

**Two halves.** During the hand, nothing eases. The object and its guide sit under the pointer on every frame, previewed in the real page. After the hand, layout settles with a short spring, 200 to 350 ms, critically damped or under 4 percent overshoot. Everything that arrives grows in: cards unfurl from the button that opened them, sections sprout, photos develop, drops bloom into place. Layout changes animate from old visual rect to new rect with FLIP. Press feedback is 90 to 250 ms. Hover feedback is 140 to 250 ms. Cards arrive in about 220 ms from their anchor, staggered 28 to 45 ms when they come in a group. Nothing snaps or flashes, nothing pops in dead, and no fade hides a jump. Under reduced motion, remove transforms and use a short crossfade or nothing.

**Builder test.** Record the drag and release. Watch each frame. Check that the guide sits under the pointer, the moving object has no easing, and every arrival grows in from its anchor. Attach a trace for the transition. Run the same flow with reduced motion. Interrupt one animation with another and check that nothing jumps.

**BLOCK when.** The pointer leads and the object lags. A drag is eased. Release teleports. A fade covers a jump. Things appear fully formed instead of growing in. A new gesture jumps because an old animation was not cancelled. Overshoot exceeds 4 percent. Reduced motion still animates position.

### 4. Instant answer

**On a canvas.** Every tap, key, and drop shows a visible response within 100 ms. Local work never shows a spinner. Progress for slow work sits inside the object being made, never in a blocking overlay. INP stays under 100 ms on a mid phone. The first frame after pointer down shows the pressed or picked-up state.

**Builder test.** Measure event timing with `durationThreshold: 16` on a throttled phone and a laptop. Count frames from tap to visible response in a recording. Attach the click count with each step justified.

**BLOCK when.** INP is 100 ms or more. A spinner appears for local work. A blocking overlay covers the canvas while the person is editing.

### 5. No dead ends

**On a canvas.** Every action offers a one-step undo, except an action that cannot be undone, which says so before it runs. Undo in the middle of a drag cancels the drag. One conceptual change is one undo step. Deletions offer Undo in the toast. Errors appear where the problem is, keep what the person typed, and say what to do. Nothing scolds. Saving never strands a draft.

**Builder test.** Drag, drop, resize, delete, then undo each. Undo during an active drag. Undo after a refresh where the product promises it. Cause a save error and check the typed content. Re-check that closed panels stay closed.

**BLOCK when.** An edit cannot be undone. Undo loses work or points at deleted objects. An error clears input. The only error guidance is a code or a red outline.

### 6. Everything fits

**On a canvas.** From 390 to 1440 px and at 200 percent zoom: no overflow, no clipped or one-word line, no scrollbar inside a card, nothing 1 px out of line. Spacing, radius, shadow, and type come from tokens. Cumulative layout shift is 0 on app screens. Free positions are normalized and mapped to flow, so real text expands the layout and a phone gets a clean stacked order. A published page keeps its layout without JavaScript where the product allows it.

**Builder test.** Capture every state at 390, 1440, and 200 percent zoom. Try the longest plausible title and the smallest viewport. Publish, disable JavaScript, and compare the page. Check that the same free-position document survives width changes.

**BLOCK when.** The layout works only at the design width. Raw pixel positions break on a phone. Text clips, overflows, or collapses to a one-word line. CLS is above 0. A scrollbar appears inside a card.

### 7. Warm light, calm surfaces

**On a canvas.** One light direction, warm whites, umber or moss tinted shadows, a soft glow on focus, a highlight on the sunny edge. One accent per screen, blooming sparingly, generous space. Chrome recedes and the content is the hero. Controls appear where and when they are needed. Cards anchor to the object they change. No permanent chrome wall, no interface narration, no decorative badges, no repeated counts. No pure black, no neutral gray shadows, no flat white app walls, no default browser controls.

**Builder test.** Count accent colors on each screenshot. Name the sun direction and the content hero of each screen. Sample computed shadows and backgrounds and confirm they are tinted warm. Read every visible string and cut any that narrates what the interface already shows.

**BLOCK when.** A second accent color appears. Shadows are neutral gray or pure black. Backgrounds are flat sterile white. Permanent chrome crowds the canvas. Interface narration, decorative badges, or repeated counts remain.

### 8. Alive with delight

**On a canvas.** Every completion, pickup, drop, and detent gets a living acknowledgement: a bloom, a settle, a soft highlight, a small wonder, a quiet natural sound where the product has sound. Picking up, closing a seam, dropping a photo, reaching a detent, publishing, and saving have distinct small moments. Ambient life keeps the resting screen breathing: one slow loop of drifting light, motes, or sway. Delight is light, motion, growth, sound, and small surprise. Keep each moment quiet and brief. Never confetti, clip art, cartoon props, or emoji, and never a low-quality beep.

**Builder test.** Name the completion moment and its wonder of every core flow and attach the frame that shows it. Record the ambient loop and its trace. Run the flow with sound off and confirm nothing is lost without it. Listen to every sound on speakers and a phone.

**BLOCK when.** A core flow ends with no acknowledgement. The resting screen is completely static. A sound is harsh, low quality, or ignores mute. The acknowledgement is loud, long, cartoonish, or blocks the next action.

### 9. Beauty that stops you

**On a canvas.** Each screen should make a person pause and call it lovely next to the best app in its category. Redesign template-default looks. The editor should make someone want to touch it, not merely tolerate it. Warm light, botanical color, touchable material, a living detail, and one clear focal point all show in the first still. Run the stop test: show a still for three seconds to someone who does not know the product. They should say lovely, cozy, or want to touch, not dashboard or form. Compare the category leader's equivalent screen at 390 and 1440 px.

**Builder test.** Attach the leader comparison and the hero still. Say which is better and why. Run the stop test and write down what the person said. Name one detail that proves care and one that still feels generic, then fix the generic one.

**BLOCK when.** The screen reads as competent template output. The still could be mistaken for a default admin template. No leader comparison or stop test exists for a new surface.

### 10. Smooth always

**On a canvas.** 60 fps on scroll, drag, and transitions on a mid phone and a laptop. No frame interval of 20 ms or more in a drag, scroll, or transition. No jank while data loads. Measurement and rendering stay inside the frame budget.

**Builder test.** Attach a Chrome trace of each drag, scroll, and transition. On iOS and Android, attach a 60 fps recording plus Instruments Animation Hitches or Macrobenchmark `FrameTimingMetric`. Measure INP and CLS at the defined throttles.

**BLOCK when.** A trace shows a frame interval of 20 ms or more during a core drag, scroll, or transition. Loading data causes visible jank. A spinner blocks a local edit.

## Invariants of an unbreakable, beautiful canvas

Use this list as the definition of "impossible to break, hard to make ugly" for a canvas editor. Every item must be true after any normal gesture.

**Space**

- Every object stays inside its live bounds after drag, resize, snap, and release.
- Every object keeps its minimum size. Text blocks keep enough room to set a legible line.
- Objects collide only when the design intends overlap. Moving one object makes room for it.
- Free positions are stored in normalized units and mapped to flow tracks. Every supported width produces a valid layout.
- On a phone, the content stacks in reading order.

**Type and color**

- Text stays above the readable minimum and inside its measure band.
- Titles auto-fit or wrap without clipping. No single orphaned word line where the product forbids it.
- Text contrast is at least 4.5:1. The palette resolver repairs weak colors instead of asking the person to fix them.
- Interactive targets grow to 44 px on touch. Focus rings stay visible.

**Content**

- Required content cannot be deleted by accident. The last main text block stays or returns when dragged off.
- One source of truth holds shared facts. Listings and announcements reference the live event, and one edit updates both.
- Invalid colors, files, and data URIs are refused before rendering. Valid content is never silently dropped.
- Per-size edits keep a focal point, not a pixel position, when a design changes shape.

**State**

- Every normal action is undoable in one step.
- Undo during a drag cancels the drag. Redo stays coherent after undo.
- Preview state does not enter history. A drag commits once on release.
- A deleted or undone object closes its panel. No control points at a ghost.
- Guest edits live in a local draft before sign-in. Refresh keeps the draft and history where promised.
- A conflict keeps both copies. The editor turns clean only after the exact sent document is confirmed.
- A published link is checked signed out before it is offered.

**Motion**

- No layout change teleports. FLIP carries the old visual rect to the new one.
- No active drag has easing. No in-flight animation is left to fight a new gesture.
- Reduced motion removes transforms. Nothing depends on animation to be understood.
- CLS is 0. INP stays under 100 ms. No frame interval reaches 20 ms during core drag, scroll, or transition.

**Beauty**

- Every screen has one sun direction, warm whites, and tinted shadows. No pure black, no neutral gray shadows, no flat sterile white walls.
- One accent color blooms per screen. A second accent is a BLOCK.
- Every arrival grows in: unfurl, sprout, develop, or bloom. Nothing pops in dead.
- One ambient life layer runs slowly and quietly at rest, pauses when hidden or offscreen, and costs no frame.
- Sound, where the product has it, is natural, quiet, high quality, and one per core moment. It is muteable and the mute sticks.
- Every core moment has at most one small wonder. It never blocks, never moves layout, and is skipped under reduced motion.
- Brand colors are folded into the botanical palette and text stays at 4.5:1.
- The hero still passes the stop test: a stranger says lovely, not dashboard.

**Copy**

- No product, site, legal, or marketing copy carries internal project names, nicknames, or old labels.
- Interface copy names the task, object, date, or price. It does not narrate the interface or explain what a visible control obviously does.

## Proof gate

A build is not Bloom because the builder says so. It is Bloom when the evidence in [abuse-test.md](abuse-test.md) and the beauty pass in [beauty.md](beauty.md) passes.

The evidence pack contains:

- Playwright videos of each core flow at 1440 px and 390 px.
- Still shots of every state at 390 px, 1440 px, and 200 percent zoom.
- Hero stills at 1440 and 390, with the accent count written next to them.
- The click count from intent to result, with every step justified.
- INP and CLS measurements at the defined throttles.
- A Chrome trace for each drag, scroll, and transition, plus the ambient life layer.
- The sound list and mute check where the product has sound.
- The wonder list per core moment.
- The same core flows with reduced motion.
- Native recordings and hitch measurements where native apps exist.
- A PASS or BLOCK verdict for each of the ten rules, with the frame, file, or number that shows it.

Any rule at BLOCK blocks the merge, the same as a HIGH finding. Missing evidence is unchecked work and cannot count as a pass.
