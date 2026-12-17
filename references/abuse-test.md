# Bloom Abuse Test and Proof Gate

Run these tests before calling any fluid surface or canvas editor complete. A claim without a measurement, trace, or screenshot is unchecked work, not a pass. Apply all core tests plus any spatial, timeline, or studio tests that belong to your Adoption Scope.

## 1. Automated Audit Command (Web)

Run the bundled Chromium audit script against any running local or live URL:

```bash
PLAYWRIGHT_PATH=/path/to/node_modules/playwright \
  node scripts/bloom-audit.mjs http://127.0.0.1:4173
```

It verifies:
- Real measured Event Timing INP (< 100 ms) across interactive controls.
- Cumulative Layout Shift (`CLS = 0`) on load and after interactions.
- Zero horizontal overflow at `390 px`, `1440 px`, and `200%` zoom.
- Zero console errors and zero uncaught page errors.
- Visible `:focus-visible` outlines on keyboard navigation.
- Clean `prefers-reduced-motion: reduce` behavior.
- Visual-tell hygiene check (zero inline `transition: all`, zero unguarded `100vw` overflow traps, zero missing `alt`/accessible names on interactive controls).

## 2. Forty-Eight Worst-Case Stress Tests

### Direct Manipulation and Reflow (1–12)
1. **Drag below threshold:** Click a draggable block and move 2 px (mouse) or 5 px (touch). Must remain a click/selection, never start a drag or push history.
2. **Drag across entire stage:** Reorder first item to last and last to first. Pointer tracking stays 1:1 with zero easing; neighbors reflow cleanly via FLIP or springs.
3. **Mid-drag Escape:** Drag halfway to a new slot and press `Escape`. Ghost disappears, original layout restores, history count unchanged.
4. **Mid-drag Undo:** Press `Cmd/Ctrl+Z` while holding a drag. Drag cancels first without undoing the previous committed edit.
5. **Mid-drag window blur / pointercancel:** Trigger `blur` mid-drag. Listeners abort cleanly; no stuck ghost or floating drag badge.
6. **Rapid interruption x10:** Switch layouts, filters, or order 10 times in 2 seconds. Active animations cancel and recapture live coordinates; zero teleporting or stuck states.
7. **Seam shut protection:** Drag a split seam all the way to the edge. Secondary pane closes cleanly; dragging against the last required primary flow refuses cleanly without emptying the workspace.
8. **Floating plate wrap:** Drag a floating image directly through a body paragraph. Words glide smoothly around it on springs at 60 fps with zero overlapping ink.
9. **Photo drop onto paragraph:** Drop a photo onto the left side vs right side of a text section. Every word survives; photo takes the dropped side; one undo restores both.
10. **Handle touch size:** On touch viewports (390 px or native mobile), verify interactive handles expose >= 44×44 px hit area without cluttering visual appearance.
11. **Floating toolbar clamping:** Select an element at the top-left and bottom-right corners. Floating micro-toolbar stays completely inside viewport bounds and vanishes during drag.
12. **Zero chrome at rest:** Deselect everything. Confirm zero permanent drag bars, selection boxes, or floating handles remain visible over the finished work.

### Solver and Break-UI Extremes (13–24)
13. **Runaway headline (140+ chars):** Paste a 140-character headline. Binary-search auto-fit shrinks smoothly within the legal band; zero clipping, zero horizontal overflow.
14. **Single-character and empty text:** Clear a heading or enter `"A"`. Layout stays valid, target remains clickable and focusable, zero zero-height collapse.
15. **Unbreakable token:** Paste a 50-character URL or unbroken word. `overflow-wrap: anywhere` / solver wraps cleanly without widening the grid track.
16. **White ink on light surface:** Force `#ffffff` text on a cream/paper background. Solver repairs ink immediately to >= 4.5:1 contrast.
17. **Neon brand injection:** Supply `#ff00e5` or `#00ff22` brand color. Solver softens chroma and guarantees >= 4.5:1 button/accent contrast without showing a scolding warning.
18. **Bright photo under white text:** Place light photography behind headline text. Adaptive scrim deepens automatically so text contrast holds.
19. **Extreme narrow resize:** Drag a split/photo width handle past minimum and maximum. Stretches smoothly or clamps cleanly to the legal band; snaps cleanly at balanced detent.
20. **Multi-format parity:** Move a photo focal point to `(80%, 25%)`, switch 1:1 -> 4:5 -> 9:16 -> 16:9. Same semantic text, same focal point, readable type scale on every ratio.
21. **Export parity:** Export PNG/HTML/SVG. Verify file dimensions, non-blank real rendering, and visual match with the live stage.
22. **Duplicate rapid add:** Click "+ Add" 5 times rapidly. No ID collisions, no vertical overlap, each insertion grows smoothly and undoes cleanly.
23. **Required block deletion guard:** Attempt to delete the last remaining required block. System keeps it intact and explains calmly why.
24. **Taste-offset preservation:** Nudge margin or scale slightly tighter than default, then change aspect ratio, window width, or column layout. Preference carries within the new legal band.

### History, Drafts, and AI Safety (25–30)
25. **Typing coalescing:** Type a 25-character sentence steadily inside one field. One `Cmd+Z` undoes the whole sentence, not a single character.
26. **Delete + Undo panel cleanup:** Select an optional block (opening its floating toolbar), delete it, then undo. Toolbar closes on delete; undo restores the exact block cleanly.
27. **Atomic draft persistence:** Edit text, palette, and order, then reload. Exact draft restores with zero flash.
28. **Corrupt storage recovery:** Write malformed JSON and out-of-range numbers into storage, reload. App validates, clamps or falls back cleanly with zero thrown errors.
29. **Typed AI op preview:** Apply a multi-op patch preview. Confirm every op passed through the solver, Discard restores exact prior state, Keep creates exactly one undo entry.
30. **Offline resilience:** Disconnect network while editing. Local edits, solver, drafts, and undo continue uninterrupted.

### Performance, Accessibility, and Craft (31–40)
31. **INP < 100 ms:** Measure real Event Timing across tabs, swatches, undo, reset, and drag commits on throttled CPU. Worst interaction < 100 ms.
32. **CLS = 0:** Measure `layout-shift` entries without recent input across load, scroll, tab switch, and publish. Total CLS = 0.000.
33. **60 fps frame trace:** Record frame intervals during continuous drag, zoom, and spring reflow. Zero frame stalls >= 20 ms.
34. **390 px mobile viewport:** Full layout check across every mode. Zero horizontal overflow (`scrollWidth <= clientWidth`), usable controls, clean stacking.
35. **1440 px desktop viewport:** Hero headline, lead, and primary action fit cleanly above the fold; gutters cap gracefully at 1920 px.
36. **200% browser zoom:** Verify zero overlapping controls, zero clipped buttons, zero horizontal overflow.
37. **Full keyboard pass:** Reach every mode, section, handle, swatch, undo, and export with `Tab`, `Enter`, `Space`, `Arrow` keys, and `Escape`; verify visible focus ring on every stop.
38. **Reduced motion pass:** Enable `prefers-reduced-motion: reduce`. Springs, inertia, ambient drift, particles, and audio turn off; layout updates land immediately with zero visual breakage.
39. **Foley audio / haptics pass:** Where audio is enabled, toggle mute, verify persistence across reload, confirm rapid clicks respect cooldowns without clipping, confirm silence when tab is hidden.
40. **Visual stop test:** Inspect resting and active screenshots at 1440 px and 390 px. Confirm disciplined accent, hue-tinted shadows, zero AI-slop tells, and category-leader craft.

### Universal Fluidity, Spatial, and Framework Tests (41–48)
41. **Velocity flick handoff:** Perform a fast short flick toward the next slot, drawer stop, or column. Release momentum carries smoothly into the projected target instead of dropping dead or snapping backward.
42. **Rubber-band boundary drag:** Pull an item, timeline clip, or scrubber past its soft min/max boundary. Surface yields smoothly with asymptotic resistance during drag and springs cleanly back to the exact legal bound on release.
43. **Detent hysteresis (zero flutter):** Move slowly across a magnetic snap line by ±1 px. Guide locks cleanly at `enter` threshold and holds steady until crossing `exit` threshold, with zero flicker or rapid double ticks.
44. **Cursor-anchored zoom:** On an infinite canvas, board, or zoomable timeline, zoom from 50% to 300% and back over an off-center landmark. The world point under the cursor stays pinned to the exact same screen pixel.
45. **Timeline / track ripple collision:** Drag or trim a clip into a neighboring clip on an exclusive track. Neighbors ripple smoothly aside on springs with zero overlap; canceling restores exact prior timestamps; committing creates one undo step.
46. **Multi-select group transform:** Marquee-select 4 items on a board or stage, drag and snap as one group, then press Undo. Relative spacing stays intact throughout and one `Cmd+Z` restores all 4 items.
47. **Zero framework re-render thrash:** In React, Vue, Svelte, or Flutter, profile a continuous 2-second drag. Confirm zero component tree re-renders per `pointermove` and a single committed state update on release.
48. **Idle CPU rest:** Leave the settled interface untouched for 3 seconds after a spring or inertial pan finishes. Confirm `requestAnimationFrame` / render loop sleeps completely at 0% idle CPU (excluding any explicitly budgeted, visibility-paused ambient layer).
