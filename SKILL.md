---
name: bloom
description: Build, upgrade, or review fluid canvas editors and direct-manipulation interfaces to Bloom, a standard for editors that feel alive. Bloom covers warm light, living motion, growth, natural sound, small wonders, and a solver that keeps every result beautiful and hard to break. Use when things are dragged, resized, reordered, composed, recolored, or edited in place and the result must be effortless to start, endlessly customizable, delightful, and hard to make ugly. Covers website builders, page and document editors, spread and book studios, graphics and slide builders, inline editing, live reflow, snapping, constraint solvers, spring motion, undo, onboarding, ambient life, sound, and the proof gate. Trigger when the person asks for Bloom, a fluid canvas editor, direct manipulation, an editor that feels alive or beautiful, live reflow, or anything that should be impossible to break.
triggers:
  - bloom
  - bloom standard
  - bloom skill
  - fluid canvas editor
  - fluid editor
  - canvas editor
  - website builder
  - graphics studio
  - design editor
  - make the editor feel fluid
  - make the editor feel alive
  - make it beautiful and dynamic
  - feels stiff
  - feels janky
  - drag and drop
  - live reflow
  - impossible to break
  - direct manipulation
tags:
  - canvas
  - editor
  - direct-manipulation
  - interaction
  - constraints
  - motion
  - beauty
  - delight
  - sound
  - javascript
  - design-engineering
---

# Bloom

## What it is

Bloom is a standard for canvas editors and direct-manipulation interfaces that feel alive. It treats feel and beauty as one property of the system: the hand leads, the solver makes the result fit, and the screen stays warm, alive, and hard to break.

The physics of the editor:

- Zero effort to a good result.
- Infinite freedom to change anything.
- No normal path that ends in broken or ugly.
- The software does the fitting. The person states intent.
- And it is lovely enough to stop you in your tracks.

Those promises pull against each other. A template gives zero effort and no freedom. A blank canvas gives freedom and no guarantee. Bloom resolves the tension with a solver: free hand input goes in, a valid and good-looking layout comes out, and the person's taste survives inside the bands.

A photograph dropped on a paragraph keeps the words and takes the chosen side. Neighbors make room before release. A long title wraps and the section grows instead of clipping. A phone gets its own stacked layout. The drop blooms in with a small ring of petals, the detent gives a soft chime, and undo puts the whole step back.

Bloom does not borrow another product's look. The beauty comes from warm light, touchable surfaces, living motion, natural sound, small wonders, and a solver that keeps every result well set. Those are system properties, defined as tokens, behavior, and tests.

## Use this skill when

- Building or auditing a canvas editor: website builder, page or spread editor, book studio, graphics studio, slide or deck builder, collage or board tool, diagrammer, visual document editor.
- Editing happens on the object itself: drag, resize, reorder, drop, recolor, swap, or type in place.
- A screen needs fluid, forgiving interaction even if it is not a full canvas.
- Someone asks for Bloom, wants the editor "more beautiful and dynamic", or says it feels stiff, brittle, template-bound, flat, dead, or cheap.
- Writing constraints, snapping, reflow, spring motion, undo, autosave, onboarding, or AI edits for any of the above.
- Designing the light, motion, ambient life, sound, color, or surfaces of an editor or canvas product.

Do not use it for pure illustration, brand identity, or static marketing pages. Pair it with the repo's visual system for those.

## The Bloom feel

Beauty is built into the system and checked as hard as layout validity, not added at the end. The full guide, with values and code, is in [references/beauty.md](references/beauty.md).

- **Warm light.** One sun direction, warm whites, umber and moss tinted shadows, a soft glow on focus, a top-edge highlight like sun on paper. Nothing pure black, nothing flat gray, nothing clinical.
- **Living world.** The resting screen breathes: drifting light, floating motes, a slow sway, a soft cloud shadow, faint parallax. Quiet, continuous, paused offscreen, off under reduced motion.
- **Growth.** Things arrive by growing: cards unfurl from the button that opened them, sections sprout, photos develop in, drops bloom into place. Nothing pops in dead.
- **Tactility.** Surfaces feel touchable: paper grain, soft pebble buttons, brass or wood accents, rounded organic corners, slightly irregular lines. Hover lifts toward the light; press presses in.
- **Botanical color.** Warm neutrals plus a family of moss, sage, honey, terracotta, morning blue, and blossom. Brand colors are folded into that world by the resolver. One accent blooms at a time.
- **Natural physics.** Motion is springy, curved, and staggered like living things, never linear and never mechanical.
- **Sound like the world.** Natural, quiet, high quality: wood, paper, chime, bird, water. One sound per core moment, mute that sticks, never a beep.
- **Small wonders.** Small gifts make it fun: a petal ring on drop, a glint on the detent, a leaf that drifts off on delete, a firefly after idling. A few frames, never blocking, off under reduced motion.
- **Quiet chrome.** The interface dissolves into soft tokens. The canvas is a place you want to be.
- **The stop test.** A stranger sees a still and stops. If the still could be swapped for a default admin template, it fails.

## The ten rules

Full definitions, builder tests, and BLOCK conditions live in [references/standard.md](references/standard.md).

1. **The software does the fitting.** The person states intent. The system works out keys, order, layout, defaults, and fit. No setup step or confirm that a smart default could remove. Confirm only when the action sends a message, moves money, shares private data, deletes data, or accepts terms.
2. **Touch the thing itself.** Edit in place. Tap the text to change it. Drag the handle on the object. A card blooms beside the touched zone. No permanent inspector rail, no separate form for what is already on the canvas.
3. **Blooms into place.** During the hand, nothing eases: the object and its guide sit under the pointer on every frame. After the hand, layout settles with a short spring, 200 to 350 ms, under 4 percent overshoot, and everything that arrives grows in (unfurls, sprouts, blooms) instead of popping in dead. Nothing snaps or flashes. Reduced motion removes transforms.
4. **Instant answer.** Every tap, key, and drop shows a visible response within 100 ms. Local work never shows a spinner. Progress for slow work sits inside the object being made. INP stays under 100 ms on a mid phone.
5. **No dead ends.** Every action has a one-step undo, including an undo in the middle of a drag. Errors appear at the problem, say what to do, and keep what the person typed. Nothing scolds.
6. **Everything fits.** From 390 to 1440 px and at 200 percent zoom: no overflow, no clipped or one-word line, no scrollbar inside a card, nothing 1 px out of line. Cumulative layout shift is 0. A published page keeps its layout without JavaScript where the product allows it.
7. **Warm light, calm surfaces.** One light direction, warm whites, tinted shadows, one accent per screen, generous space. Chrome recedes and the content is the hero. Controls appear where and when they are needed. One control exists once. Count accents per screenshot; a second accent is a BLOCK. Grey, flat, or clinical surfaces are a BLOCK.
8. **Alive with delight.** Every completion, pickup, drop, and detent gets a living acknowledgement: a bloom, a soft highlight, a small wonder, a quiet natural sound. Ambient life keeps the resting screen breathing. Delight is light, motion, growth, sound, and small surprise, never confetti, clip art, or cartoon props. Name the completion moment of each core flow and attach the frame that shows it.
9. **Beauty that stops you.** Each screen makes a person stop and say it is lovely, beside the best app in its category. Put the leader's equivalent screen beside ours at 390 and 1440 px and say which is better and why. Take one still; if it could be mistaken for a default admin template, it fails.
10. **Smooth always.** 60 fps on scroll, drag, and transitions on a mid phone and a laptop. No dropped frame at 20 ms or more during a drag, scroll, or transition. No jank while data loads.

## Build it in this order

### 0. Name the objects, invariants, and the beauty brief

- Write the semantic document first: `SiteDoc`, `Design`, `Recipe`. It holds content, IDs, order, settings, and references to native data. It does not hold DOM nodes, pixel rects from one viewport, or transient drag state.
- List every object the hand can touch and every gesture. Give each gesture a click, tap, or keyboard path.
- Write the invariants that must hold after every edit: inside bounds, minimum legible size, no unintended overlap, content preserved, contrast floor, valid export, one-step undo, zero layout shift.
- Write the beauty brief in one short block: one sun direction, a warm neutral plus botanical palette, one material, one ambient life layer, a sound palette, and the small wonder that belongs to each core moment. Every screen inherits it. The details are in [references/beauty.md](references/beauty.md).
- Name the ways a normal person could make it ugly or broken. Name the ways the screen could go dead: flat gray, static, popping in, beeps, template look. Each one becomes a guardrail or a test.

### 1. Put a solver behind every edit

- Write pure functions before any canvas code: `constrain`, `harmonize(prev, next, cause)`, `resolve(recipe)`, `snapFrame`, `makeRoom`, `arrangeFrames`, `resolvePalette`, `autoFit`.
- Make the solver the single authority for editor, server, preview, export, and published page. A hand-made request must not reach the renderer with an unharmonized value.
- Keep only valid states representable. If a choice is illegal, remove it from the control or step to the nearest legal choice. Example: when a trim drag empties the legal range for three columns, step down to two and keep dragging.
- Preserve taste offsets. Measure how far the person's chosen size sat from the old best size, carry that offset to the new frame, and clamp to the new band. A person's tighter or looser setting survives later drags.
- Resolve color into the world, not only into contrast. Fold brand colors into the warm palette: tint shadows toward umber or moss, soften neon, choose a botanical accent from the brand hue. The resolver returns the shadow, glow, and accent together so no screen invents its own gray.
- Treat a template as a seed, never a cage. Loading a seed is one history entry, and every feature remains switchable afterward.
- Keep layout in flow: CSS grid or flex with real text heights so wrapping expands tracks. Store free positions in normalized units and map them to grid tracks on each width. On a phone, collapse to one column. Never store raw pixels that work at one width.

### 2. Make the canvas direct

- The open page is the editor. Zones and objects are in tab order. Handles fade in near the pointer and grow to 44 px on touch. A floating card anchors to the touched zone. A dock at the foot holds the tools, with one control function shared by the card and the tray.
- On phones, use one page or section at a time, bottom sheets no taller than about 46 percent of the viewport, and sideways-scrolling tools.
- Start drags from pointer events, not HTML5 drag-and-drop. Use a 3 px threshold for a mouse and 8 px for touch. Listen on `window` with an `AbortController`. Cancel on Escape, blur, `pointercancel`, or a second touch.
- Preview in the real page while the pointer moves. Suspend CSS transitions on the moving thing. Commit once on release. A click that never crossed the threshold stays a click. A drag never adds history entries while it moves. Announce the result through a live region after commit.
- Show a ghost at the drop point and seams between sections while dragging. Dropping one photo onto a paragraph places the photo on the chosen side and keeps the text. Dropping several creates a gallery. One undo reverses the whole drop.
- Use a body-level drag badge with `translate3d` so clipped ancestors and backdrop filters cannot cut it off.

### 3. Make every edit safe and good-looking

- Clamp to live bounds on every move. Enforce the minimum size, then clamp the position so the resized box stays inside. Snap to parent edges, center lines, and sibling edges within about 7 to 9 screen pixels, converted to model units. Clamp again after snapping. Show the guide only while it is active.
- Make room by moving only neighbors that intersect the new footprint. Keep the pointer's grab point fixed. Process in vertical order. Measure heights from the live DOM, including wrapped text and loaded images, so reflow matches what the person sees.
- Use bands and detents. A band is the legal range for a value. A detent is a pull point such as equal margins, a standard page size, or the center line. Mirror paired values when they come within a few pixels. Let arrow keys move one step and Shift plus arrow move five.
- Auto-repair brand and legibility. Resolve colors so text reaches 4.5:1 contrast, pick the foreground from the darker or lighter option, deepen a weak background rather than warning. Auto-fit long titles. Clamp element scale to a readable range. Validate colors and data URIs before rendering.
- Never delete required content. Dragging the last text block off the page returns it or holds it. Removal is explicit and undoable. Keep one live event in the data and let the listing and announcement reference it, so one edit updates both and one undo reverses both.
- When size changes, keep per-size overrides. Changing from square to story reflows from the same semantic model and preserves the crop focal point, not the old pixel positions.
- Dress every surface in the palette: warm tinted shadows, soft radii, a faint paper grain, a top highlight like sun on paper. No pure black, no flat gray, no default browser control styling.

### 4. Make it move like a hand, then bloom like a living thing

- During a drag, the hand wins: no easing, no spring, no React state per pointer move. Write styles directly or batch them in `requestAnimationFrame`. The guide sits under the pointer.
- After a layout change, use FLIP. Measure the visible rects before the DOM write, cancel in-flight animations, then animate from the old visual rect to the new one. Settle in 280 to 320 ms with a critically damped spring or under 4 percent overshoot.
- Use small motion values: press 90 ms, hover 140 ms, bloom 220 ms, settle 280 to 320 ms, ambient loops 6 to 20 s. Stagger a row or grid so things arrive like dominoes or unfolding leaves. Cancel an in-flight animation before measuring the next move so interruption never jumps.
- Everything that appears grows in. A card unfurls from the button that opened it. A section sprouts from the plus. A photo develops in. A new item blooms into its slot. Nothing pops in dead.
- Ambient life at rest. One slow, quiet loop keeps the screen breathing: drifting light, floating motes, a sway, a soft cloud shadow. Long periods, low amplitude, transform only, paused when hidden or offscreen, removed under reduced motion.
- Sound like the world, not the computer. Natural, quiet, high quality: wood, paper, chime, bird, water. One sound per core moment, none on routine typing or scroll, a mute control that sticks, preloaded after the first gesture. Never a beep.
- Small wonders. One unearned gift per core moment: a ring of petals on a drop, a glint on the detent, a leaf drifting off on delete, a firefly after idling. A few frames, never blocking, skipped under reduced motion, never clip art.
- No linear slides. No fade that hides a jump. Under `prefers-reduced-motion: reduce`, remove transforms, stop ambient loops, skip wonders, and use a short opacity change or nothing.
- Keep the frame budget: transform and opacity only, cached measurements, no layout reads inside pointer handlers where avoidable, no per-move commit, 60 fps, zero layout shift, INP under 100 ms.
- Make completion feel finished with a bloom, a settle, a soft highlight. Loud confetti and cartoon sparkles belong to the rejected look.

### 5. Bring the beauty layer

- **Light.** Pick one sun direction and a warm key light. Warm whites (linen, cream, sand), shadows tinted toward umber or moss, a soft glow on focus, a thin top highlight on raised things. No pure black, no neutral gray, no harsh border.
- **Material.** Paper grain, soft pebble buttons, brass or wood accents, organic rounded corners, slightly irregular lines. Hover lifts toward the light. Press presses in.
- **Palette.** Warm neutrals plus a botanical family: moss, sage, honey, terracotta, morning blue, blossom. One accent blooms at a time. Brand colors resolve into this world.
- **Ambient life.** One layer, slow, quiet, transform only, paused offscreen, off under reduced motion.
- **Sound.** A small natural palette, quality-checked on speakers and a phone, quiet, toggleable, never beeps.
- **Small wonders.** Assign one wonder to each core moment. If it costs a frame, cut it.
- **The stuck still.** Take a screenshot before moving on. If it could be mistaken for a default admin template, go back to the light and palette.

### 6. Make history and saving boring

- Keep the document immutable. Group typing by active field within about 1.2 seconds. Keep drag previews and hover previews out of history. Undo in the middle of a drag cancels the drag first.
- Close a floating panel when its object disappears. Group one conceptual change as one undo step. Offer Undo in the removal toast.
- Save local drafts before sign-in. Let a guest type a name and open the editor immediately, with no imposed wait. Keep draft saves atomic. Persist history and draft across refresh where the product promises it.
- On conflict, keep both copies and let the person choose. Mark the editor clean only when the exact sent document is confirmed. Keep the last copy usable during an outage.

### 7. Make onboarding part of the canvas

- Start from the person's job or week, not from a list of tools. One name opens a draft. The guided path asks one plain question at a time, saves progress in the tab, shows the live page while asking, and ends at a review with Edit as the primary action.
- Omit unknown facts instead of inventing them. A suggestion needs a source, a visible preview, and an explicit choice. Never fill a public site with private account data.
- Visual thumbnails beat settings. Show template and palette choices as real, living previews. No mandatory build screen, no artificial delay, no sign-in wall before editing.
- The first view is alive from the first second: the page is already blooming in, the light is warm, the place feels like somewhere you want to stay.
- Verify the public link signed out before offering it. A saved version or a green DNS badge is not proof that a family can open the page.

### 8. Let AI help inside the same rules

- AI returns a typed patch or recipe, never free-form DOM or code edits. Run every answer through the same solver as the hand, so the helper cannot produce a layout the handles could not.
- Preview the change on the canvas. List each setting as before and after. Offer Keep and Discard. Keep commits one history entry.
- Use selected public content only. Keep private records, contact lists, payment details, and personal data out of the request. Do not show model names or timing in the interface.
- Generated pictures fill named slots. They keep focal point and crop, preview before apply, and never silently replace personal photographs.

### 9. Prove it before showing anyone

- Run the abuse suite in [references/abuse-test.md](references/abuse-test.md). Record the evidence pack: video, stills, hero stills, click count, INP, CLS, frame trace, sound pass, ambient trace, reduced-motion pass, keyboard pass, phone and desktop, 200 percent zoom.
- Run the beauty pass in [references/beauty.md](references/beauty.md): hero still, grow-in, ambient life, sound, small wonders, palette harmony, warmth. A stranger should stop at the still.
- Score all ten rules PASS or BLOCK with a frame or file as evidence. Any BLOCK stops the merge.
- Report what was checked and what was not. A missing trace or a skipped flow is unchecked work, not a pass.

## Architecture at a glance

| Layer | Owns | Never does |
|---|---|---|
| Document model | semantic content, IDs, order, settings, native data references | hold DOM, raw viewport pixels, or transient drag state |
| Resolver | bounds, bands, detents, geometry, contrast, palette harmony, auto-fit, layout tracks | read the DOM, run async work, mutate state |
| Stage | live DOM, zones, handles, ghost, guides, focus order | invent geometry outside the resolver |
| Interaction | pointer capture, thresholds, preview, cancel, commit | push every move into history |
| Motion | FLIP, settle, bloom, growth, staging, interruption, reduced motion | animate an active drag |
| Beauty layer | light, material, ambient life, natural sound, small wonders | block interaction, spend a frame, or ignore reduced motion |
| History and save | snapshots, grouping, undo, local draft, conflict handling | lose typed work or flood history |

## Reference implementations

Reusable code shapes are in [references/blueprints.md](references/blueprints.md): pointer drag, constraints, snap and reflow, FLIP springs, palette resolution, history, drafts, onboarding, and performance.

## Kill on sight

- A permanent side inspector as the only way to edit what is already visible.
- A modal or separate form for content on the canvas.
- A blank canvas with no seed, or a template with locked doors.
- Dragging with easing, lag, or a guide that trails the pointer.
- React state commits on every `pointermove`.
- Layout jumps, flashes, or fades hiding teleportation.
- A jump when a new drag interrupts an in-flight animation.
- Free pixels that break at the next width instead of normalized frames and flow.
- Text that clips, overflows, becomes a one-word line, or drops below a readable size.
- A brand color that produces unreadable text and only shows a warning.
- Undo that loses typed work or leaves a panel pointing at a deleted block.
- Errors that clear the input, scold, or give no next step.
- Spinners for local work, blocking overlays, imposed waits.
- Overshoot above 4 percent, linear slides, or a second accent color.
- Flat gray shadows, pure black text, sterile white backgrounds, default browser chrome.
- A resting screen with nothing alive on it.
- Things that pop in dead instead of growing in.
- Confetti, clip-art, cartoon props, or emoji pretending to be delight.
- Low-quality beep sounds, or silence where the product has sound.
- A screen that could be swapped for a default admin template.
- Ambient motion that costs frames or ignores reduced motion.
- A published link offered before it is verified signed out.
- Copy that names an internal project or narrates the interface.

## Review verdict

Use this shape when reviewing a build:

```
Bloom: PASS | BLOCK

Promise check
- Effortless default: PASS | BLOCK, evidence
- Infinite customization: PASS | BLOCK, evidence
- Impossible to break / hard to make ugly: PASS | BLOCK, evidence
- Beauty: PASS | BLOCK, hero still

Ten rules
1. Software does the fitting: PASS | BLOCK, frame or file
2. Touch the thing itself: PASS | BLOCK, frame or file
3. Blooms into place: PASS | BLOCK, video frame or trace
4. Instant answer: PASS | BLOCK, INP number
5. No dead ends: PASS | BLOCK, flow evidence
6. Everything fits: PASS | BLOCK, 390 / 1440 / 200 percent shots
7. Warm light, calm surfaces: PASS | BLOCK, accent count, still
8. Alive with delight: PASS | BLOCK, completion frame, sound list
9. Beauty that stops you: PASS | BLOCK, hero still, leader comparison
10. Smooth always: PASS | BLOCK, frame trace and CLS

Beauty pass: hero still, grow-in, ambient trace, sound, wonders, palette warmth
Abuse suite: n passed, n failed, n not run
Unchecked work: ...
```

Any BLOCK blocks the merge. Every BLOCK names the exact frame, file, or measurement that shows it, and the fix to re-check.

## References

- [references/standard.md](references/standard.md): the full standard, vocabulary, ten rules with builder tests and BLOCK conditions, and the invariants of an unbreakable canvas.
- [references/beauty.md](references/beauty.md): the beauty layer in detail: warm light, materials, botanical color, growing motion, ambient life, natural sound, small wonders, and the beauty pass.
- [references/blueprints.md](references/blueprints.md): architecture and code patterns for pointer drag, constraints, snap and reflow, FLIP springs, guardrails, beauty layer, history, drafts, onboarding, and performance.
- [references/abuse-test.md](references/abuse-test.md): the worst-case test script, evidence pack, measurement recipe, and ten-rule scorecard.
