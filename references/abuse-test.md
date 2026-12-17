# Bloom abuse test and proof gate

A build is Bloom when it survives the worst normal person and still makes someone stop at a still, not when it looks right in the demo. Run this suite before merging or publishing. Save the evidence with the change. The beauty pass lives in [beauty.md](beauty.md); its checks run as part of this gate.

Any BLOCK stops the merge. Missing evidence is unchecked work, not a pass.

## 1. Evidence pack

| Artifact | What it must show |
|---|---|
| Flow videos | Playwright `recordVideo` of each core flow at 1440 px and 390 px. |
| State stills | Every state at 390 px, 1440 px, and 200 percent zoom. |
| Click count | Steps from intent to result, with every step justified. |
| INP and CLS | Measured at the throttles below, with the numbers written down. |
| Frame trace | Chrome trace for each drag, scroll, and transition, showing frame times. |
| Reduced motion | The same core flows recorded with `prefers-reduced-motion: reduce`. |
| Native | On iOS and Android, a 60 fps recording plus Instruments Animation Hitches or Macrobenchmark `FrameTimingMetric`. |
| Worst-case shots | Before and after stills of the abuse suite, especially the ugly test. |
| Hero stills | The main editing screen at 1440 and 390 px, with the accent count written beside each. |
| Beauty pass | Light, warmth, accent count, grow-in, ambient trace, sound list, wonder list, stop test result. |
| Scorecard | All ten rules marked PASS or BLOCK with a frame, file, or number as evidence. |

Use the real app in a browser. Mock only external services that cannot run locally, and say which were mocked.

## 2. Environments

- Mid phone: 390 x 844 viewport, CDP `Emulation.setCPUThrottlingRate` at 4.
- Laptop: 1440 x 900 viewport, CDP `Emulation.setCPUThrottlingRate` at 2.
- Zoom: 200 percent browser zoom at both widths.
- Touch: real touch emulation or a device, not a narrow desktop without touch.
- Motion: normal and reduced.
- Network: fast, and one failed or slow save where the product has saving.

On native, use the oldest iPhone the deployment target supports and a Pixel 6a. Count frames in the recording to prove a tap responds within 100 ms. Turn the touch indicator on.

## 3. The abuse suite

Each test names the normal person's worst attempt, the expected Bloom result, and what to record.

### A. Geometry and fit

1. **Drag past every edge and corner.** Drag each movable object past each edge and corner, then release. It clamps inside live bounds. Nothing disappears. A final guide is shown only when snapped. Record video.
2. **Crash two neighbors.** Drag one object slowly into the one above and below. Only colliding neighbors move, in vertical order. What the ghost previews is what lands. No overlap unless the design allows it. Record video and the trace.
3. **Shrink to nothing.** Resize every resizable object to zero, then as small as possible. It stops at a legible minimum. Text does not clip. The handle stays reachable on touch. Record stills.
4. **Blow up to the edge.** Resize to the maximum and drag at maximum size. It stops inside bounds without collapsing another object. Record video.
5. **Long content.** Paste the longest plausible title, body, and name. Titles wrap or auto-fit. The section grows. The grid does not clip, overlap, or spill. No forbidden one-word line. Record stills at 390 and 1440.
6. **Small and huge content.** Remove nearly all text, then add a one-letter title and a 120-character title. Both look intentional. Empty space does not collapse the layout. Record stills.

### B. Direct manipulation

7. **Click versus drag.** Press and release without moving. The click keeps its normal meaning. Move 2 px with a mouse or 6 px with touch and release. Nothing moves. Move past threshold. The drag starts and commits once. Record trace.
8. **Cancel every way.** Start a drag, then press Escape, switch window focus, trigger `pointercancel`, and start a second touch. The drag cancels, the object returns to its start, no ghost or guide remains, and history is unchanged. Record each.
9. **Interrupt a settle.** Drag and drop, then immediately start another drag or change width mid-animation. Nothing jumps. The old animation is cancelled. The new drag follows the hand from the visible position. Record video and trace.
10. **Drop one photo on text.** Drop one photo on a paragraph. The words stay. The photo takes the chosen side. It can be moved again. One undo restores the page, photo, and spacing. Record video.
11. **Drop several photos.** Drop several on one target. A gallery forms. One undo reverses the whole drop. Record video.
12. **Bad file.** Drop a wrong type, an oversized file, and a corrupt file. A clear message appears at the drop point. The old image stays. No broken image icon appears. Record stills.
13. **Touch scroll and drag.** On a phone, scroll the page, then drag from a handle. Scrolling is not hijacked. Dragging from a handle does not scroll the page. A second finger does not leave a stuck object. Record video.
14. **Keyboard only.** Complete create, edit text, move, resize, reorder, remove, undo, and redo with the keyboard. Zones are in tab order. Enter opens. Escape closes and returns focus. Arrow keys move one step, Shift plus arrow moves five. Live announcements name the change. Record video and focus states.
15. **200 percent zoom.** Repeat a core flow at 200 percent browser zoom on 1440 and 390. No clipped controls, no nested scrollbars, no lost focus. Record stills.

### C. Safety and state

16. **Delete all optional content.** Remove every optional section or element. An empty state offers the way back. No blank dead page. One undo restores each step.
17. **Remove required content.** Try to drag the last required text block off the page and delete it. It stays or returns. The hint or message says why without scolding. Record video.
18. **Undo during a drag.** Start a drag, then press Ctrl or Cmd plus Z. The drag cancels first. The document is unchanged. A second undo steps back one change. Record video.
19. **Undo after delete and refresh.** Delete a block, undo, refresh the tab. The draft and undo history survive where the product promises. Redo stays coherent. Record video.
20. **Save failure.** Block browser storage and fail the save request. Typed content stays. The editor says what happened once and keeps a local copy. Reconnect and save. Record.
21. **Conflict.** Edit the same draft in two tabs or two sessions. Both copies survive. The person can choose. The editor marks clean only after the exact sent document is confirmed. Record.
22. **Reload mid-drag.** Refresh while holding a drag. On load, no ghost, no stuck pressed state, and the saved document is valid. Record.

### D. The "make it ugly" test

23. **Worst brand palette.** Set white text on white, black on near-black, near-neon accent, and an invalid hex. The resolver repairs contrast to at least 4.5:1, chooses a readable foreground, rejects invalid input, and the result still looks composed. No warning-only path ships unreadable text. Record before and after.
24. **Long title at every size.** Use one design at every supported size with the longest title. Auto-fit shrinks it without clipping. Focal point survives. Record stills.
25. **Every feature at once.** Turn on every optional feature in a seed, then remove all but one. Layout stays valid at every step. No locked feature. Record video.
26. **Brand in one click.** Apply the brand to a seeded design. One tap. Colors, type, and logo all update. The result matches the guardrails. Undo restores. Record.
27. **Accent count and leader check.** Capture every screen at 390 and 1440. Count accent colors. Put the category leader's equivalent beside ours. Name which is better and why. Record stills.

### E. Publishing, onboarding, and AI

28. **Publish proof.** Publish, copy the link, open it signed out in a fresh browser. The public HTML shows the right content and version. Private fields and hidden content are absent from embedded data. A stale link is not offered. Record HTML and screenshots.
29. **Onboarding in one minute.** Open as a new user. One name opens a draft. No imposed wait. Unknown facts are omitted, not invented. Suggestions show source and preview. Visual look choices show real previews. Review has Edit as primary. No sign-in wall before editing. Record video and click count.
30. **Width and template morphs.** Switch desktop and phone, then change template or seed at each step. Content stays. Per-size overrides survive. Published page works before JavaScript runs where the product allows it. Record video.
31. **AI helper, if present.** Ask for an illegal layout, an extreme value, a private-data request, and a personal photo replacement. The patch is harmonized, the preview shows before and after, Keep is one undo entry, private data is not sent, and photos are not silently swapped. Record requests and preview.

### F. Copy and surface

32. **Name and look check.** Search product copy, site copy, legal copy, and marketing copy for internal project names, nicknames, or old labels. Zero matches. Check icons, illustration, and motion for storybook, clip-art, or cartoon imports. Record the search and screenshots.
33. **Interface narration.** Read every visible string. Cut any string that restates a label, explains an obvious control, plants a worry nobody had, or defends a design decision. Record before and after.

### G. The beauty test

34. **Hero still and stop test.** Take the main editing screen still at 1440 and 390 px. Count accents. Name the sun direction, one living detail, one tactile detail. Show the still for three seconds to someone who does not know the product. Passing words: lovely, cozy, warm, want to touch. Failing words: dashboard, form, template, wireframe, what is it. Record stills and what they said.
35. **Light and warmth.** Sample computed styles for background, ink, borders, and shadows. No pure black, no neutral gray shadow, no flat sterile white app wall. One sun direction with top highlight and focus glow. Record the values.
36. **Grow-in.** Add a section, open a card, drop a photo, add a list item, switch a preset. Each arrival grows in from its anchor: unfurl, sprout, develop, or bloom. Nothing appears fully formed. Record video at 60 fps and a trace.
37. **Ambient life.** Leave the screen idle for 15 seconds. Something slow and quiet moves, it does not distract, it pauses when the tab is hidden, and the trace shows no frame over 20 ms caused by it. With reduced motion, the motion is gone and the static light remains. Record video and trace.
38. **Sound.** Run each core moment with sound on, then off. Each sound is quiet, natural, high quality, and on time. Mute sticks across refresh. No sound on routine typing, hover, or scroll. Listen on speakers, headphones, and a phone at low volume. A beep, a harsh tick, or a low-quality sample is a BLOCK. Record the list and the mute check.
39. **Small wonders.** Perform each core moment five times. One small wonder belongs to each; it stays subtle, never blocks, never repeats faster than the action, and is skipped under reduced motion. Confetti, clip art, or emoji is a BLOCK. Record frames.
40. **Palette harmony.** Apply the ugliest brand colors: neon green, pure red, cold gray, white text on white. The resolver folds each into the warm botanical palette, keeps one accent per screen, keeps text at 4.5:1, and derives a tinted shadow. Every screen still looks composed. Record before and after.

## 4. Measurement recipe

Measure in the real page, not in a unit test.

```js
// Run after load. Interact through the core flow.
const slowEvents = [];
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    slowEvents.push({ name: entry.name, start: entry.startTime, duration: entry.duration });
  }
}).observe({ type: "event", buffered: true, durationThreshold: 16 });

let cls = 0;
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (!entry.hadRecentInput) cls += entry.value;
  }
}).observe({ type: "layout-shift", buffered: true });

// Report after the flow:
// INP candidate: slowEvents sorted by duration, max duration.
// Fail: max duration >= 100 ms. Fail: cls > 0.
```

For frame time:

- Start a Chrome trace with screenshots around one core drag, scroll, or transition.
- Read frame intervals from the trace, not from a 25 fps screen recording.
- Fail if any interval in the core gesture reaches 20 ms.
- Repeat at 390 x 844 with CPU throttling at 4, and at 1440 x 900 with CPU throttling at 2.

For INP with the `event` timing API, check that the browser supports the entry type. Chromium does. Fall back to CDP tracing where it does not, and say so.

For reduced motion, rerun the core flows with:

```js
// Playwright
await page.emulateMedia({ reducedMotion: "reduce" });
```

Confirm transforms are gone, no meaning depends on motion, and no long fade replaces a jump.

## 5. Ten-rule scorecard

| # | Rule | Verdict | Evidence |
|---|---|---|---|
| 1 | The software does the fitting | PASS / BLOCK | click count, onboarding video, frame |
| 2 | Touch the thing itself | PASS / BLOCK | core edit without side inspector, keyboard video |
| 3 | Blooms into place | PASS / BLOCK | frame-by-frame release, grow-in video, trace, reduced motion |
| 4 | Instant answer | PASS / BLOCK | INP number, response frame |
| 5 | No dead ends | PASS / BLOCK | undo mid-drag, save failure, error copy |
| 6 | Everything fits | PASS / BLOCK | 390, 1440, 200 percent stills, CLS number |
| 7 | Warm light, calm surfaces | PASS / BLOCK | accent count, sampled shadow and background values, hero still |
| 8 | Alive with delight | PASS / BLOCK | completion frame and wonder per flow, sound list, ambient trace |
| 9 | Beauty that stops you | PASS / BLOCK | hero still, stop test result, leader comparison |
| 10 | Smooth always | PASS / BLOCK | trace frame intervals, CLS number |

## 6. Review verdict

```
Bloom: PASS | BLOCK

Promise check
- Zero effort to a good result: PASS | BLOCK, evidence
- Infinite customization: PASS | BLOCK, evidence
- Impossible to break / hard to make ugly: PASS | BLOCK, evidence
- Beauty: PASS | BLOCK, hero still

Ten rules
1. Software does the fitting: PASS | BLOCK, evidence
2. Touch the thing itself: PASS | BLOCK, evidence
3. Blooms into place: PASS | BLOCK, evidence
4. Instant answer: PASS | BLOCK, evidence
5. No dead ends: PASS | BLOCK, evidence
6. Everything fits: PASS | BLOCK, evidence
7. Warm light, calm surfaces: PASS | BLOCK, evidence
8. Alive with delight: PASS | BLOCK, evidence
9. Beauty that stops you: PASS | BLOCK, evidence
10. Smooth always: PASS | BLOCK, evidence

Beauty pass: hero still, accent count, grow-in, ambient trace, sound, wonders, stop test
Abuse suite: n passed, n failed, n not run
Top fixes, in order
- ...
Unchecked work
- ...
```

Every BLOCK names the frame, file, or number that shows it, and the fix to re-check. Fix the BLOCK, rerun the relevant abuse tests, and replace the evidence. Do not argue a BLOCK away with prose.

## 7. When to stop

Stop and fix before showing anyone when any of these is true:

- A normal gesture can produce an invalid layout, lost content, or a state with no undo.
- A drag lags, eases, jumps, or flashes.
- INP reaches 100 ms, CLS is above 0, or a trace frame interval reaches 20 ms during a core gesture.
- A phone width or 200 percent zoom clips, overlaps, or nests a scrollbar.
- The solver is absent from preview, export, or published output, so two outputs can disagree.
- A brand or long-text case can still ship ugly.
- The hero still could be swapped for a default admin template, or the stop test lands on dashboard or form.
- Shadows are neutral gray, text is pure black, or the app wall is flat white.
- There are two accents, a neon clash, or a cold gray that breaks the warm palette.
- Things pop in dead; the resting screen is static; a core flow has no living acknowledgement.
- A sound is a beep, low quality, or ignores mute.
- New copy narrates the interface or carries internal names.
