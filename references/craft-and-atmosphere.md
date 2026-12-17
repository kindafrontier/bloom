# Bloom Craft and Atmosphere

How to make any direct-manipulation interface feel tactile, luminous, and unmistakably crafted while adapting naturally to the host product's visual world.

## 1. Adapt to the Product's Material World

Bloom is not a single aesthetic skin. It is a discipline of **material honesty, directional light, and quiet chrome** that fits editorial studios, crisp productivity utilities, dark grading suites, and playful creative sandboxes alike:

| World | Ground & Stage | Ink & Shadow Tint | Surface Accent | Material Cue |
|---|---|---|---|---|
| **Daylight Studio** (editorial, publishing, web) | Warm rag linen, cream paper, soft timber mat | Deep umber ink (`#241d17`), shadow RGB `74 52 30` | One botanical or mineral ink (forest moss, burnished brass, cobalt rubric) | Fine rag grain (<= 4%), top specular edge, crisp hairline rules |
| **Gallery Stone** (architecture, portfolios, print) | Pale limestone, alabaster sheet, warm travertine | Charcoal-sepia (`#1f1e1c`), shadow RGB `48 44 38` | Single terracotta, deep ultramarine, or oxblood | Architectural proportions, sharp typographic scale, subtle elevation |
| **Darkroom / Cinema** (video, grading, audio, CAD) | Deep warm obsidian (`#141312`), charcoal mat (`#1c1a18`) | Soft parchment (`#f2ede4`), rim highlight `rgb(255 245 230 / .08)` | Warm amber or calibrated signal teal | Subtle vignette light falloff, matte instrument controls, crisp hairlines |
| **Swiss Utility** (tasks, calendars, tables, code, dashboards) | Crisp alabaster (`#fafaf8`) or cool paper (`#f7f8fa`) | Slate-graphite (`#181a1f`), shadow RGB `24 28 38` | Single calibrated cobalt, vermilion, or emerald | Razor-sharp 1 px borders, generous typographic breathing room, zero grain |
| **Living Sandbox** (consumer creative apps, maps, planners, music) | Sunlit warm or sky-tinted ground, buoyant elevated cards | Soft charcoal (`#211e1a`), tinted elevation shadow | One joyful primary hue with soft tonal tints | Tactile lift on grab, subtle velocity tilt, optional warm foley and haptics |

Whatever world the product lives in, five craft rules always hold:

1. **One consistent key light.** Pick a light direction (e.g., top-left 35–40 degrees) and honor it everywhere: subtle top-edge highlight (`inset 0 1px 0 rgb(255 255 255 / .65)` on light surfaces, `rgb(255 248 236 / .09)` on dark), directional tinted shadow beneath.
2. **Never neutral gray shadows or pure `#000` ink.** Always tint shadow RGB channels toward the surface's warm or cool ink (`rgb(var(--shadow-rgb) / .14)`). Avoid stark `#000000` text or raw flat `#ffffff` wireframe cages.
3. **One accent blooms at a time.** Selection frames, primary actions, and active detents share one disciplined accent family (plus a quiet brass/ink selection frame on canvases where user content carries its own palette). A second competing accent color is a BLOCK.
4. **The stage looks finished at rest.** Hide drag handles, selection frames, column resize bars, and micro-toolbars until hover, focus, or selection. When a person lets go and steps back, they see their work, never an admin cage.
5. **No visual slop tells.** Never ship italic accent words inside roman headings, all-caps tracked eyebrows on every block, floating sparkle badges, colored stripe borders along card edges, decorative pulsing status dots, card-inside-card nesting, or narrated helper copy explaining obvious buttons.

## 2. The Material Brief

Write one concise Material Brief at the start of any project so every screen, handle, and popover shares one coherent world:

```text
World:       Daylight Studio (sunlit rag paper & warm timber desk)
Key light:   Top-left 38 deg; top-edge highlight; umber-tinted shadow (74 52 30)
Tokens:      Ground #f5efe4 | Sheet #fffdf8 | Ink #261f18 | Muted #6b5d4f
Accent:      Deep moss (#4c6438) for shell actions; burnished brass (#b3853a) for canvas selection
Surface:     3.5% paper grain on mat only; crisp 1px hairlines; zero nested card borders
Chrome:      Pure canvas at rest; proximity brass frame on hover/select; floating micro-toolbar
Motion:      1:1 drag + rubber-band limits; velocity-preserving springs; 18-stop linear() FLIP
Foley/Hapt:  5.4kHz lowpass bus (studios) or native light haptics / silent (quiet utility tools)
Moments:     Detent = brief glint + tick; drop = spring settle; publish = top light sweep
Calm gate:   Reduced motion disables springs, inertia, particles, ambient drift, and audio
```

## 3. Direct-Manipulation Chrome Discipline

Great tactile interfaces feel effortless because their chrome knows when to stay invisible and when to meet the hand:

- **Resting state:** Zero `[::]` grip bars stamped over sections or cards. Zero permanent right-hand inspector panels for properties already visible on stage.
- **Hover / Focus state:** A crisp 1 px hairline frame, subtle edge grip, or trim handle fades in (`140 ms` opacity only, never shifting layout).
- **Selection state:** A refined 1.5–2 px selection frame with crisp 10–12 px corner/edge handles (expanding to 44×44 px hit targets via transparent padding on touch devices).
- **Floating micro-toolbar:** Anchored cleanly 10–12 px above or beside the selected object, clamped strictly inside the viewport/stage bounds, containing only the 3–5 controls relevant to *that* object. The instant a pointer drag crosses threshold, the micro-toolbar fades out cleanly so the object and drop seams have full clarity.
- **Ephemeral drag readouts:** Show numeric readouts (`42% · Balanced`, `1080 × 1350`, `01:14.2`, `$48k`) in a tiny floating pill *only while dragging, trimming, or scrubbing*, then fade them away cleanly after release. Never bolt a permanent telemetry bar onto the stage.

## 4. Calibrating Foley Audio and Native Haptics

Sound and haptics turn digital geometry into physical weight only when calibrated to the product:

- **Quiet utility tools (Tier 1–2: task boards, calendars, tables, dashboards):** Default to **silent** on desktop (rely on crisp visual detent glints and tactile motion) and light native haptics (`UIImpactFeedbackGenerator(.light)` / `Haptics.impactAsync(Light)`) on mobile touch detents. Offer sound only as an explicit opt-in if desired.
- **Expressive creative studios & sandboxes (Tier 2–3: spreads, site builders, music/timeline/poster tools):** Warm, lowpass-filtered foley makes detents, drops, and layout switches feel genuinely alive.
  1. **Warmth first:** Route every voice through a shared master gain (`~0.35–0.55`) and a lowpass biquad filter (`~4800–5600 Hz`, `Q = 0.4`) so nothing ever sounds sharp or tinny on laptop speakers.
  2. **Cohesive cue palette:** Limit to 6–7 physical verbs (`lift`, `tick`, `plop`, `paper`, `pick`, `chime`, `publish`).
  3. **Humanization and rate-limiting:** Enforce per-cue minimum cooldowns (`tick: 90ms`, `lift: 110ms`, `plop: 140ms`, `paper: 200ms`, `chime: 500ms`) and apply ±2–3% random pitch and ±5% gain variation (plus round-robin buffers when using recorded foley files).
  4. **Strict silence rules:** Never play before `navigator.userActivation.hasBeenActive`, never play when `document.hidden`, silence under `prefers-reduced-motion: reduce`, and persist the mute toggle cleanly in `localStorage`.

## 5. Earned Living Details (Zero Kitsch)

What makes an interface genuinely memorable, where you want to linger and move things around simply to feel them respond, comes from **physics and light**, never cartoon props:

- **Words parting around a moving plate:** Dragging an image through typeset copy parts every word on damped springs and flows them back behind it at 60 fps.
- **Neighbors making room:** Dragging a timeline clip, kanban card, or spatial note smoothly ripples siblings out of the way before you even release.
- **Rubber-band edge tension:** Pulling past the start of a timeline, top of a list, or edge of a margin yields smoothly like tensioned silk instead of slamming into concrete.
- **Landmark morphing:** Switching layouts, filters, or device frames glides the actual hero photo, chart bars, or cards into their new geometry rather than flashing a replacement tree.
- **Luminous completion sweep:** Publishing or exporting sends a single quiet 3 px gradient light sweep along the top edge (`900 ms`, `transform` only) without shifting a single pixel of layout.
- **Ambient breath (studios only):** At most one ultra-slow (`14–22 s`) subtle atmospheric light drift behind the mat, transform-only, paused via `IntersectionObserver` / `visibilitychange` when offscreen or hidden, disabled under reduced motion.

Never use: exploding confetti cannons, bouncing emoji, cartoon leaves stuck behind cards, idle-timer gimmick fireflies, or blocking celebration modals.

## 6. The Stop Test and Leader Comparison

Before claiming any surface is done:

1. Capture real screenshots of the resting surface (desktop 1440 px and mobile 390 px, or primary native form factors) plus an active mid-drag/selection frame.
2. **The 3-second stop test:** Look at the resting still cold. If the first impression is "generic admin dashboard", "template wireframe", or "AI landing page", strip the clutter and fix the light, proportion, and typography before touching features.
3. **Leader comparison:** Place the capture beside the best real tool in the same category. Name one specific craft detail where ours is stronger and one detail that still feels generic, then fix the generic detail immediately.
