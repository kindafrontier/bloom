# Bloom beauty

This is the reference behind the beauty half of Bloom. Read it whenever you build or review the look, motion, sound, or feel of an editor or canvas product.

A beautiful editor makes a person stop, breathe, and want to touch something. This guide makes that quality concrete enough to build and to judge.

## 1. What makes an editor feel alive

| Quality | What it means | In your editor |
|---|---|---|
| Warm light | Low golden sun, soft glow, dappled shade | One sun direction, warm whites, umber-tinted shadows, glow on focus and hover, light falling across the canvas |
| Softness | Rounded forms, soft edges, no hard corners | Organic radii, soft pebble buttons, diffuse shadows, no default rectangles |
| Life at rest | The room breathes even when nothing happens | A slow ambient layer: drifting motes, a dappled light slide, a gentle sway, faint parallax |
| Growth | Arrivals open rather than appear | Cards unfurl, sections sprout, photos develop in, drops bloom into place |
| Tactility | Surfaces feel touchable | Paper grain, wooden dock, brass handles, pressed-in states |
| Natural color | Warm neutrals with botanical accents | Warm neutrals plus a botanical family, one accent blooming at a time |
| Living physics | Pieces settle with weight and softness | Springs under 4 percent overshoot, curved paths, staggered cascades, weighty drag, soft landing |
| Sound | Natural, quiet, wooden and airy | Quiet, natural, high quality cues: wood, paper, chime, bird, water |
| Small wonders | One unearned detail at the right moment | Petal ring on drop, glint on a detent, leaf drifting off on delete, firefly after idling |
| Quiet | The interface recedes | Chrome dissolves into soft tokens; the canvas is a place |

If a screen has the layout right and none of this, it is a wireframe. If it has all of this and the solver fails, it is a pretty toy. Bloom is both.

## 2. The beauty brief

Write this once per product. Every screen inherits it. Keep it in one block in the repo.

```
Sun:        top left, 38 degrees warm key, soft fill from the south
Light:      warm white surfaces, umber-tinted shadows, top-edge highlight, glow on focus
Palette:    warm neutrals (linen, cream, parchment) plus moss, sage, honey, terracotta,
            morning blue, blossom; one accent per screen
Material:   paper grain at 4 percent, soft pebble buttons, brass handles, timber dock
Shape:      10 to 18 px radii for controls, 2 to 4 px for small marks, softly irregular lines
Life:       drifting light motes and a 12 s dappled-light slide, paused offscreen
Growth:     cards unfurl from their anchor, sections sprout, photos develop, drops bloom
Sound:      wood tap, paper swish, soft chime, distant bird; quiet; mute persists
Wonder:     drop = petal ring; detent = glint; delete = leaf; publish = bloom burst + chime;
            idle 20 s = one firefly passing
Off switch: prefers-reduced-motion removes transforms, ambient life, and wonders
```

If the block is empty, you do not have a Bloom screen yet.

## 3. Starter tokens

Adapt to the host product's visual system. These values are a proven starting point for a warm, living canvas. Check contrast after any change.

```css
:root {
  /* light and warm neutrals */
  --sun-angle: 38deg;
  --linen: #f6efe2;
  --cream: #fbf6ea;
  --parchment: #f1e6d2;
  --sand: #e7d7bd;
  --ink: #33291f;
  --ink-soft: #6a5a48;

  /* botanical family */
  --moss: #6f8a52;
  --sage: #a9b88a;
  --honey: #d8a24a;
  --terracotta: #c26a4a;
  --morning: #8fb4c7;
  --blossom: #e3a7ad;

  /* warm shadow and glow */
  --shadow-warm: 86 62 38;
  --glow: #ffe2a8;

  /* shape and motion */
  --radius-pebble: 14px;
  --radius-card: 20px;
  --press: 90ms;
  --hover: 140ms;
  --bloom: 220ms;
  --settle: 300ms;
  --ease-bloom: cubic-bezier(.34, 1.36, .64, 1);
  --ease-settle: cubic-bezier(.22, 1, .36, 1);
}
```

Warm card, warm shadow, sun on the top edge:

```css
.bloom-card {
  background: var(--cream);
  color: var(--ink);
  border-radius: var(--radius-card);
  border: 1px solid rgb(var(--shadow-warm) / .10);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .65),
    0 1px 2px rgb(var(--shadow-warm) / .10),
    0 10px 28px -8px rgb(var(--shadow-warm) / .28);
  transition: transform var(--hover) var(--ease-settle), box-shadow var(--hover) var(--ease-settle);
}
.bloom-card:hover {
  transform: translateY(-2px);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .75),
    0 2px 4px rgb(var(--shadow-warm) / .12),
    0 16px 36px -10px rgb(var(--shadow-warm) / .32);
}
.bloom-card:active {
  transform: translateY(0) scale(.992);
  transition-duration: var(--press);
}
```

Pebble button:

```css
.pebble {
  border: 1px solid rgb(var(--shadow-warm) / .14);
  border-radius: var(--radius-pebble);
  background: linear-gradient(180deg, #fffdf6, var(--linen));
  color: var(--ink);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .9),
    0 1px 1px rgb(var(--shadow-warm) / .12),
    0 4px 10px -4px rgb(var(--shadow-warm) / .28);
  transition: transform var(--hover) var(--ease-settle), box-shadow var(--hover) var(--ease-settle);
}
.pebble:hover { transform: translateY(-1px); }
.pebble:active { transform: translateY(1px) scale(.985); box-shadow: inset 0 2px 4px rgb(var(--shadow-warm) / .22); }
.pebble:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgb(var(--glow) / .85), 0 0 0 5px rgb(var(--moss) / .45);
}
```

Paper grain overlay, subtle enough to feel, not see:

```css
.grain::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  opacity: .05;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
```

## 4. Warm light

- Pick one sun direction and keep it for every raised thing. Highlight on the sun edge, shadow on the opposite side.
- Backgrounds are warm: linen, cream, parchment, sand. Never a flat `#ffffff` wall except a real paper sheet in a book or print product.
- Shadows are tinted, never gray or black. Use the umber shadow token or a deeper mix of the brand hue. A neutral `rgba(0, 0, 0, .2)` shadow is a BLOCK.
- Raised things get a thin top highlight, like sun catching paper. `inset 0 1px 0 rgb(255 255 255 / .6)`.
- Focus and hover glow with warm light: a soft ring in honey or glow, never a hard blue outline. Keep the visible focus ring at least 3:1 against its background.
- Optional dappled light: two soft radial gradients of warm cream with low alpha, slowly drifting over the canvas. One layer, behind content, no pointer capture.
- Contrast still wins. Warm light never lowers text below 4.5:1. Run the palette resolver from `blueprints.md` section 9 after tinting.

BLOCK when: pure black text, neutral gray shadows, a flat white app background, or no light direction at all.

## 5. Soft handmade surfaces

- Radii: 10 to 18 px for buttons and small cards, 20 to 28 px for big sheets, 2 to 4 px for small marks. A 0 px radius on interactive controls reads as enterprise software.
- Material accents: brass for handles and knobs, timber for a dock or tray, paper for sheets, soft clay for swatches. Use them sparingly so they read as crafted objects, not decoration.
- Hover lifts toward the light: 1 to 2 px rise and a slightly larger, softer shadow. Press presses in: down 1 px, smaller shadow, inner shadow, scale under 1 percent.
- Slight irregularity makes things feel made by a hand: a 1.5 px border that is warmer on the sun edge, a soft wobble in a decorative leaf, a stitch line. Keep text and controls crisp.
- No glassmorphism slabs, no hard 1 px gray grids, no drop shadow on everything. Depth is reserved for what is raised.

BLOCK when: default browser buttons are visible, borders are hard gray hairlines everywhere, or nothing on screen feels touchable.

## 6. Botanical color and the palette resolver

| Role | Example | Notes |
|---|---|---|
| Canvas | linen `#f6efe2` | warm paper; never stark white |
| Card | cream `#fbf6ea` | one step lighter, top highlight |
| Sunken | parchment `#f1e6d2` | wells, tracks, pressed areas |
| Ink | umber `#33291f` | warm black, never `#000` |
| Ink soft | `#6a5a48` | secondary text, still 4.5:1 on cream |
| Accent | moss `#6f8a52` | one per screen; blooms sparingly |
| Accent soft | sage `#a9b88a` | tinted fills, chips, guides |
| Warm pop | honey `#d8a24a` | glow, highlights, detents |
| Earth pop | terracotta `#c26a4a` | warnings, warmth, editorial marks |
| Cool pop | morning `#8fb4c7` | links, calm states |
| Blossom | `#e3a7ad` | celebration, hearts, highlights |

How the resolver folds a brand color into the world:

1. Parse and validate the hex. Reject bad input.
2. If it is near a neutral, map it to the matching warm neutral instead of a cold gray.
3. If saturation is harsh (neon), reduce saturation in OKLCH by roughly 15 to 25 percent and nudge the hue toward the closest botanical anchor. Keep it recognizable as the brand.
4. Darken or mix toward ink until text on the background reaches 4.5:1. Lighten the ink option too, then pick the better contrast.
5. Derive the shadow from the brand hue: 60 percent umber plus 40 percent deep brand, never gray.
6. Return one bundle: `bg`, `ink`, `accent`, `accentSoft`, `shadowRgb`, `glow`, `border`. Renderers read the bundle. No component invents a color.

```ts
export type Palette = {
  bg: string; ink: string; accent: string; accentSoft: string;
  shadowRgb: string; glow: string; border: string;
};

export function bloomPalette(brand: string, ink = "#33291f"): Palette {
  const safe = safeHexColor(brand) ?? "#6f8a52";
  const soft = softenNeon(safe, 0.2, BOTANICAL_ANCHORS);
  const bg = "#fbf6ea";
  const accent = ensureContrast(soft, bg, 4.5, ink);
  const shadow = mixHex(ink, shade(soft, 0.35), 0.6);
  return {
    bg,
    ink: ensureContrast(ink, bg, 4.5, "#33291f"),
    accent,
    accentSoft: mixHex(soft, bg, 0.72),
    shadowRgb: hexToRgbTriplet(shadow),
    glow: mixHex("#ffe2a8", soft, 0.25),
    border: `rgb(${hexToRgbTriplet(shadow)} / .12)`,
  };
}
```

`softenNeon`, `ensureContrast`, `mixHex`, `shade`, and `safeHexColor` are small pure helpers in the host model. Test each.

Rules:

- One accent per screen. A second accent color is a BLOCK. Use tinted neutral for secondary emphasis.
- Accents bloom, they do not flood: buttons, focus, one guide, the active tab. Most of the screen is warm neutral.
- Check the palette against 4.5:1 for text and 3:1 for large text and controls.

## 7. Motion: grow, bloom, sway

Motion values:

| Moment | Duration | Curve |
|---|---|---|
| Press | 90 ms | ease out |
| Hover lift | 140 ms | ease out |
| Card unfurl or bloom | 200 to 240 ms | `cubic-bezier(.34, 1.36, .64, 1)` |
| Layout settle (FLIP) | 280 to 320 ms | under 4 percent overshoot |
| Photo develop | 320 ms | ease out |
| Stagger between siblings | 28 to 45 ms | one wave, never a long cascade |
| Ambient sway | 6 to 20 s loop | ease in out alternate |

Growth is the signature. Everything that appears grows in. Nothing pops in dead.

```css
@keyframes growIn {
  from { opacity: 0; transform: translateY(6px) scale(.92); }
  to   { opacity: 1; transform: none; }
}
@keyframes unfurl {
  from { opacity: 0; transform: translateY(-4px) scale(.96) rotate(-.6deg); }
  to   { opacity: 1; transform: none; }
}
@keyframes develop {
  from { opacity: 0; transform: scale(1.04); filter: saturate(.6); }
  to   { opacity: 1; transform: none; filter: none; }
}
@keyframes sway {
  from { transform: rotate(-.6deg); }
  to   { transform: rotate(.6deg); }
}
@media (prefers-reduced-motion: reduce) {
  .grow, .unfurl, .develop, .sway { animation: none !important; }
}
```

- Anchor a card's `transform-origin` to the button or zone that opened it, so it unfurls from the touch.
- Stagger a grid of cards by index, 30 ms apart, capping the total under 260 ms.
- A new section sprouts from the plus that made it. A deleted thing leaves with a short shrink and fade, never a hard cut.
- A detent snap gives a 180 ms glint at the guide end and one soft chime.
- Ambient sway is decorative only: a leaf, a vine, a soft illustration. Never text, never controls.
- Interruption rule: cancel an in-flight animation before measuring the next one. A new gesture always starts from the visible position.

BLOCK when: things pop in dead, motion is linear, stagger runs longer than a breath, or reduced motion still animates transforms.

## 8. Ambient life: the breathing screen

One layer per product. Slow, quiet, behind the content, never blocking.

Options, in order of preference:

- **Dappled light.** Two or three large soft radial gradients of warm cream at 6 to 12 percent alpha drifting on a 14 to 22 second alternate loop. Transform only. One layer.
- **Light motes.** 16 to 36 small warm particles drifting upward on a slow loop, drawn on one canvas behind the content. Low alpha, no blur filter animation.
- **Sway.** A decorative leaf, sprout, or ribbon sways a degree or two, 7 to 10 second loop.
- **Cloud shadow.** One soft dark-warm radial band crosses the page over about 20 seconds. Only on large screens.

```css
.ambient {
  position: fixed;
  inset: -10%;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(38% 30% at 18% 22%, rgb(255 236 196 / .30), transparent 70%),
    radial-gradient(30% 26% at 78% 12%, rgb(255 245 214 / .22), transparent 70%);
  animation: drift 18s ease-in-out infinite alternate;
  will-change: transform;
}
@keyframes drift {
  from { transform: translate3d(-1.5%, -1%, 0) rotate(-1deg); }
  to   { transform: translate3d(1.5%, 1.2%, 0) rotate(1.2deg); }
}
@media (prefers-reduced-motion: reduce) {
  .ambient { animation: none; }
}
```

Rules:

- Pause when the document is hidden and when the layer is offscreen.
- Do not animate `filter: blur()` or large shadows. Transform and opacity only.
- Ambient life is subtle. If you notice it every time you glance, it is too loud. If you never notice it, it is too quiet.
- Under reduced motion, keep the warm light itself (static) and remove the motion.
- Never place interactive hit targets inside the ambient layer.

BLOCK when: a resting screen has nothing alive on it, or the ambient layer costs a frame or ignores reduced motion.

## 9. Sound like the world, not the computer

Sound quality is part of the beauty. A cheap beep undoes ten good screens.

Palette:

| Moment | Sound | Feel |
|---|---|---|
| Pick up | Soft wood block or a lifted breath of cloth | tactile, quick |
| Detent snap | One small glass or brass chime | reward, precise |
| Drop / place | Soft thud with a paper brush | weight, landing |
| Card open | Light paper rustle | soft, close |
| Delete | Paper swish out | gentle, not sharp |
| Photo added | One light water drop or sparkle chime | fresh |
| Publish | Three warm notes with a distant bird | completion, joy |
| Error | Soft wood knock, low | attention without scolding |

Rules:

- Natural or warm wooden timbres. No synth beeps, no square waves, no harsh ticks.
- Short: 60 to 400 ms, except publish up to 900 ms.
- Gentle attack and release to avoid clicks. Normalise around -16 dBFS peak. Default gain about 0.35.
- One sound per gesture. None on hover or scroll, none on routine typing.
- Mute toggle visible in the editor's sound or settings area, persisted across sessions.
- Unlock audio on the first user gesture. Preload after idle.
- Respect the person: if sound is off, nothing plays at all.

```ts
class Sound {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private muted = localStorage.getItem("bloom.muted") === "1";

  async unlock() {
    if (this.ctx) return void this.ctx.resume();
    this.ctx = new AudioContext();
    await Promise.all([...this.names()].map(async (name) => {
      const data = await (await fetch(`/sfx/${name}.ogg`)).arrayBuffer();
      this.buffers.set(name, await this.ctx!.decodeAudioData(data));
    }));
  }
  play(name: string, gain = 0.35) {
    if (this.muted || !this.ctx || !this.buffers.has(name)) return;
    const src = this.ctx.createBufferSource();
    const amp = this.ctx.createGain();
    src.buffer = this.buffers.get(name)!;
    amp.gain.value = gain;
    src.connect(amp).connect(this.ctx.destination);
    src.start();
  }
  setMuted(muted: boolean) {
    this.muted = muted;
    localStorage.setItem("bloom.muted", muted ? "1" : "0");
  }
  private names() { return ["pickup", "detent", "drop", "paper", "delete", "water", "publish", "knock"]; }
}
```

Quality check before shipping: listen on laptop speakers, headphones, and a phone at low volume. If any sound is harsh, clicky, or more than a little noticeable, replace it.

## 10. Small wonders

Small, unearned gifts. They make the editor fun and dynamic. Keep them few, quick, and quiet.

| Moment | Wonder | Length |
|---|---|---|
| Photo dropped | 8 to 12 petals drift outward and fade up | 500 ms |
| Detent reached | Small glint at the guide end | 180 ms |
| Item deleted | One leaf drifts down off the edge | 400 ms |
| Publish | Small bloom burst from the button | 600 ms |
| Idle for 20 s | One firefly or butterfly crosses the canvas once | 5 to 7 s |
| Save settles | Soft ring pulse on the status dot | 300 ms |
| First load | A few light motes settle into place | 600 ms |

Rules:

- Alpha at or below 0.5. A wonder should be a noticing, not a show.
- Never blocks input, never moves layout, never repeats faster than once per action.
- Uses transform and opacity only. Cap at about 12 particles per burst, capped DPR.
- Skipped entirely under `prefers-reduced-motion: reduce`.
- Not confetti, not emoji, not clip art. Simple shapes in the palette: petals, leaves, glints, motes.
- If a wonder costs a frame, cut it.

## 11. What is not Bloom beauty

- No storybook props, cartoon clip art, or themed decoration that does not belong to the product.
- No confetti cannons, rainbow gradients, glassmorphism slabs, or neon glow.
- No second accent color, no purple gradient hero, no stock admin template.
- No bounce over 4 percent, no linear slides, no looping attention magnets.
- No harsh black shadows, no sterile white walls, no default browser widgets.
- Beauty is quiet: warm light, living motion, growth, materials, sound, and small wonder.

## 12. The beauty pass

Run this with the abuse suite. Attach evidence. Any BLOCK stops the merge.

| Check | PASS looks like | BLOCK looks like |
|---|---|---|
| Hero still | A stranger pauses. Warm light, clear focal point, living detail, touchable surface. | Looks like a default admin template or a wireframe. |
| Light and warmth | One sun direction, warm whites, tinted shadows, top highlight, glow on focus. | Grey shadows, pure black, flat white walls, mixed light. |
| Accent discipline | One accent, blooming sparingly. | Two accents, neon, or a rainbow. |
| Grow-in | Every arrival unfurls, sprouts, or blooms in. | Hard pops, flashes, or dead fades. |
| Ambient life | Resting screen breathes slowly; trace shows no cost; paused offscreen; off under reduced motion. | Static screen, or a layer that burns frames. |
| Sound | Quiet, natural, high quality; mute sticks; none on routine typing. | Beeps, harsh ticks, low quality, or ignores mute. |
| Wonders | One small wonder per core moment; subtle, quick, skipped under reduced motion. | Confetti, clip art, blocking, or repetitive. |
| Palette harmony | Brand folded into the botanical palette, still readable. | Harsh neon dropped in, unreadable text, clashing accents. |
| The stop test | Show the still for three seconds to someone who does not know the product. They say "lovely", "cozy", "want to touch". | They say "dashboard", "form", "template", or "what is it?". |

Write the result as:

```
Beauty: PASS | BLOCK
Hero still: path
Light and warmth: PASS | BLOCK
Accent discipline: PASS | BLOCK, n accents
Grow-in: PASS | BLOCK
Ambient life: PASS | BLOCK, trace
Sound: PASS | BLOCK, sounds listed
Wonders: PASS | BLOCK, moments listed
Palette harmony: PASS | BLOCK
Stop test: PASS | BLOCK, what they said
```

Fix every BLOCK and rerun the beauty pass before showing anyone.
