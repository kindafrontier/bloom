# Bloom Craft and Atmosphere

How to make a direct-manipulation editor feel tactile, luminous, and unmistakably crafted without locking every product into one aesthetic skin.

## 1. Adapt to the Product's Material World

Bloom is not a cottagecore theme. It is a discipline of **material honesty, directional light, and quiet chrome** that works in any visual world:

| World | Ground & Stage | Ink & Shadow Tint | Surface Accent | Material Cue |
|---|---|---|---|---|
| **Daylight Studio** (editorial, publishing, web) | Warm rag linen, cream paper, soft timber mat | Deep umber ink (`#241d17`), shadow RGB `74 52 30` | One botanical or mineral ink (e.g., forest moss, burnished brass, cobalt rubric) | Fine rag grain (<= 4%), top specular edge, crisp hairline rules |
| **Gallery Stone** (architecture, portfolios, print) | Pale limestone, alabaster sheet, warm travertine | Charcoal-sepia (`#1f1e1c`), shadow RGB `48 44 38` | Single terracotta, deep ultramarine, or oxblood | Architectural proportions, sharp typographic scale, zero heavy drop shadows |
| **Darkroom / Cinema** (video, grading, audio, CAD) | Deep warm obsidian (`#141312`), charcoal mat (`#1c1a18`) | Soft parchment (`#f2ede4`), rim highlight `rgb(255 245 230 / .08)` | Warm amber or calibrated signal teal | Subtle vignette light falloff, matte instrument dials, crisp hairline guides |

Whatever world the product lives in, five craft rules always hold:

1. **One consistent key light.** Pick a light direction (e.g., top-left 35–40 degrees) and honor it everywhere: subtle top-edge highlight (`inset 0 1px 0 rgb(255 255 255 / .65)` on light surfaces, `rgb(255 248 236 / .09)` on dark), directional tinted shadow beneath.
2. **Never neutral gray shadows or pure `#000` ink.** Always tint shadow RGB channels toward the surface's warm or cool ink (`rgb(var(--shadow-rgb) / .14)`). Never use raw `#000000` text or stark `#ffffff` app chrome walls.
3. **One accent blooms at a time.** Selection frames, primary actions, and active detents share one disciplined accent family (plus a quiet brass/ink selection frame on canvases where user content carries its own palette). A second competing accent color is a BLOCK.
4. **The stage looks finished at rest.** Hide drag handles, selection frames, and micro-toolbars until hover, focus, or selection. When a person lets go and steps back, they see their book, website, or poster—never an admin cage.
5. **No visual slop tells.** Never ship italic accent words inside roman headings, all-caps tracked eyebrows on every block, floating sparkle badges, colored stripe borders along card edges, decorative pulsing status dots, card-inside-card nesting, or narrated helper copy explaining obvious buttons.

## 2. The Material Brief

Write one concise Material Brief at the start of any editor project so every screen, canvas handle, and popover shares one coherent world:

```text
World:       Daylight Studio (sunlit rag paper & warm timber desk)
Key light:   Top-left 38 deg; top-edge highlight; umber-tinted shadow (74 52 30)
Tokens:      Ground #f5efe4 | Sheet #fffdf8 | Ink #261f18 | Muted #6b5d4f
Accent:      Deep moss (#4c6438) for shell actions; burnished brass (#b3853a) for canvas selection
Surface:     3.5% paper grain on mat only; crisp 1px hairlines; zero nested card borders
Chrome:      Pure canvas at rest; proximity brass frame on hover/select; floating micro-toolbar
Motion:      1:1 pointer tracking; 18-stop linear() FLIP (280ms); Hooke's law springs (k=210, c=25)
Foley:       5.4kHz lowpass master bus; lift, tick, plop, paper, chime, publish; muted in calm mode
Moments:     Detent = brief glint + tick; drop = spring settle + soft motes; publish = top light sweep
Calm gate:   prefers-reduced-motion disables transforms, springs, particles, ambient drift, and audio
```

## 3. Direct-Manipulation Chrome Discipline

Great tactile editors feel effortless because their chrome knows when to stay invisible and when to meet the hand:

- **Resting state:** Zero `[::]` grip bars stamped over sections. Zero permanent right-hand inspector panels for things already on the stage.
- **Hover / Focus state:** A crisp 1 px hairline frame and a small floating grip or resize edge fade in (`140 ms` opacity only—never shifting layout!).
- **Selection state:** A refined 1.5–2 px selection frame (e.g., burnished brass or primary ink) with crisp 10–12 px corner/edge handles (expanding to 44×44 px hit targets via transparent padding on touch devices).
- **Floating micro-toolbar:** Anchored cleanly 10–12 px above or beside the selected object, clamped strictly inside the viewport/stage bounds, containing only the 3–5 controls relevant to *that* object. The instant a pointer drag crosses threshold, the micro-toolbar fades out cleanly so the object and drop seams have full visual clarity.
- **Live readouts:** Show numeric readouts (`42% · Balanced`, `1080 × 1350`, `1.25 in`) in a tiny floating pill *only while dragging or snapping*, then fade them away cleanly after release. Never bolt a permanent telemetry strip onto the bottom of the stage.

## 4. Studio Foley Audio Design

Sound turns digital geometry into physical weight—only if it is quiet, organic, and impeccably engineered. Cheap oscillator beeps ruin trust instantly.

1. **Warmth first:** Route every voice through a shared master gain (`~0.35–0.55`) and a lowpass biquad filter (`~4800–5600 Hz`, `Q = 0.4`) so nothing ever sounds sharp, clinical, or harsh on laptop speakers.
2. **Cohesive cue palette:** Limit the editor to 6–7 physical verbs:
   - `lift`: subtle filtered noise brush + gentle upward harmonic (picking up a section or plate)
   - `tick`: ultra-short dampened wood/brass click (crossing a magnetic snap line or balanced detent)
   - `plop`: soft warm low-mid thud (dropping an object into its slot)
   - `paper`: airy bandpass-filtered noise sweep (switching spreads, formats, or layouts)
   - `pick`: light muted tap (selecting a swatch, handle, or control)
   - `chime` / `publish`: soft harmonic triad with gentle decay (completing an export or publish)
3. **Humanization and rate-limiting:** Never play identical copies back-to-back. Enforce per-cue minimum cooldown intervals (`tick: 90ms`, `lift: 110ms`, `plop: 140ms`, `paper: 200ms`, `chime: 500ms`) and apply ±2–3% random pitch and ±5% gain variation (plus round-robin audio buffers when using recorded foley files).
4. **Strict silence rules:** Never play before `navigator.userActivation.hasBeenActive`, never play when `document.hidden`, silence under `prefers-reduced-motion: reduce`, and persist the user's mute toggle cleanly in `localStorage`.

## 5. Earned Living Details (Zero Kitsch)

What makes an editor genuinely enchanting—the feeling that you want to linger and move things around just to feel them respond—comes from **physics and light**, never cartoon props:

- **Words parting around a moving plate:** On a spread or editorial canvas, dragging an image through text causes every word to glide aside on damped springs and flow back behind it at 60 fps.
- **Landmark morphing:** Switching a website's layout or device width causes the actual hero photograph, headline column, and gallery frames to glide cleanly into their new geometry rather than flashing a replacement DOM.
- **Luminous completion sweep:** Publishing or exporting sends a single quiet 3 px gradient light sweep along the top edge of the stage (`900 ms`, `transform` only) and settles a calm confirmation pill without shifting a single pixel of layout.
- **Subtle material motes:** On a drop or bloom, 6–10 tiny soft-toned motes scaled to the palette drift gently outward and fade in `< 550 ms` on a single overlay layer (`pointer-events: none`), instantly disabled under reduced motion.
- **Ambient breath:** At most one ultra-slow (`14–22 s`) subtle atmospheric light gradient drift behind the desk mat—transform-only, paused via `IntersectionObserver` / `visibilitychange` when offscreen or hidden.

Never use: exploding confetti cannons, bouncing emoji, cartoon leaves stuck behind cards, idle-timer gimmick fireflies, or blocking celebration modals.

## 6. The Stop Test and Leader Comparison

Before claiming any surface is done:

1. Capture real screenshots of the resting stage (desktop 1440 px and mobile 390 px) plus an active mid-drag/selection frame.
2. **The 3-second stop test:** Look at the resting desktop still cold. If the first impression is "SaaS form", "Notion cards", "wireframe", or "AI landing page", tear out the chrome and fix the light, proportion, and typography before touching features.
3. **Leader comparison:** Place the capture beside the best real tool in the same category. Name one specific craft detail where ours is stronger and one detail that still feels generic, then fix the generic detail immediately.
