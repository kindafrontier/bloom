# Bloom

**A skill for building canvas editors that feel alive.**

Bloom is an installable standard for direct-manipulation interfaces: website builders, page and spread studios, slide and flyer makers, graphic editors, and any tool where people drag, drop, resize, reorder, recolor, and type in place. It covers interface behavior *and* beauty together, because the feel of an editor and the look of its results are one property, not two.

The four promises:

- **Zero effort to a good result.** The software does the fitting; the person states intent.
- **Infinite freedom to change anything.** A template is a seed, never a cage.
- **Nothing normal ends in broken or ugly.** A solver sits behind every edit, and it repairs rather than warns.
- **Lovely enough to stop you in your tracks.** Warm light, living motion, natural sound, quiet wonder.

![Bloom homepage](docs/images/hero-desktop.jpg)

## Watch it work

One unedited take from the live playground: drag a section, drop a photo onto a paragraph, press **Try to break it**, then cut the same design from a 1080 square to a 9:16 story and export the PNG.

![Bloom playground demo](docs/media/bloom-demo.gif)

[Demo video (MP4)](docs/media/bloom-demo.mp4) · [Live playground](https://kindafrontier.github.io/bloom/#playground)

## What this repository contains

| Path | What it is |
| --- | --- |
| [`SKILL.md`](SKILL.md) | The standard in brief: ten rules, build order, architecture, kill-on-sight list, and verdict format. |
| [`references/standard.md`](references/standard.md) | Each rule with builder tests and BLOCK conditions, plus the invariants of an unbreakable canvas. |
| [`references/beauty.md`](references/beauty.md) | The beauty layer: warm light, botanical color, growth, ambient life, sound, small wonders, and the beauty pass. |
| [`references/blueprints.md`](references/blueprints.md) | Working code shapes: pointer drag, constraints, snap and reflow, FLIP settle, palette resolver, history, drafts. |
| [`references/abuse-test.md`](references/abuse-test.md) | Forty worst-case tests, the INP and CLS recipe, frame traces, and the ten-rule scorecard. |
| [`docs/`](docs/) | The static showcase site and live playground. Zero build step, zero dependencies. |
| [`scripts/`](scripts/) | Playwright verifier and demo recorder for the playground. |

## Install the skill

Bloom is a plain skill folder. Clone it where your agent already looks for skills:

```bash
git clone https://github.com/kindafrontier/bloom.git \
  ~/.agents/skills/bloom
ln -sfn ~/.agents/skills/bloom ~/.claude/skills/bloom
```

From Frontier Git:

```bash
git clone https://git.kindafrontier.com/g/frontier/open/bloom.git \
  ~/.agents/skills/bloom
ln -sfn ~/.agents/skills/bloom ~/.claude/skills/bloom
```

Works with Claude Code, Codex, kinda, and any agent that reads `~/.agents/skills`.

Then ask for it by name, or by what you want:

> "Make this editor feel alive. Run Bloom."

> "Audit this canvas editor against Bloom and score the ten rules."

> "Make it impossible to break. Nothing the person does should make this ugly."

Bloom activates by name or by natural phrases like "fluid canvas editor" and "make the editor feel alive".

## The ten rules

Every rule is scored PASS or BLOCK with a frame, a file, or a number as evidence. One BLOCK stops the merge.

| # | Rule | The bar |
| --- | --- | --- |
| 01 | **The software does the fitting** | The person states intent. The system works out keys, order, layout, defaults, and fit. |
| 02 | **Touch the thing itself** | Edit in place. Tap text to change it. Drag the handle on the object. No permanent inspector rail. |
| 03 | **Blooms into place** | Nothing eases during the hand; layout settles in 200–350 ms under 4% overshoot and grows in. |
| 04 | **Instant answer** | Visible response within 100 ms. Local work never shows a spinner. INP under 100 ms on a mid phone. |
| 05 | **No dead ends** | One-step undo for every action, even mid-drag. Errors stay at the problem and keep what was typed. |
| 06 | **Everything fits** | 390–1440 px and 200% zoom: no overflow, no clipped lines, no CLS. |
| 07 | **Warm light, calm surfaces** | One sun direction, tinted shadows, one accent per screen. Gray and clinical is a BLOCK. |
| 08 | **Alive with delight** | Every completion, pickup, drop, and detent gets a living acknowledgement. The resting screen breathes. |
| 09 | **Beauty that stops you** | A stranger sees a still and stops. If it could be swapped for a default admin template, it fails. |
| 10 | **Smooth always** | 60 fps on scroll, drag, and transitions. No dropped frame at 20 ms or more during a core gesture. |

Read the full definitions in [`references/standard.md`](references/standard.md).

![The ten rules](docs/images/rules.jpg)

## The playground

The site is a working proof of the standard. The page you edit is the editor.

![Website canvas in the playground](docs/images/playground.jpg)

- **Drag to reorder.** Grab a section's grip. Neighbors make room before release, the seam shows where it will land, and the hand wins every frame.
- **Drop a photo onto a paragraph.** The words stay exactly where they are; the photo takes the side it was given and blooms in with a petal ring.
- **Try to break it.** Five worst-case edits run at once: a runaway title, white ink, neon magenta, a minimum-width photo, and an extra section. The solver re-inks, refits, softens, and clamps each one. One undo restores everything.
- **One design, every size.** The flyer studio drives a 1080 square, a portrait, and a 9:16 story from the same model. Move the photo to set the focal point, and **Export PNG** writes a real file.
- **Keyboard and touch.** Every gesture has a click, tap, or keyboard path; handles grow to 44 px on touch; undo works mid-drag and after a drop.

![Flyer studio](docs/images/flyer.jpg)

<p>
  <img src="docs/images/playground-drag.jpg" width="49%" alt="Dragging the Welcome section with the seam showing where it will land">
  <img src="docs/images/playground-repaired.jpg" width="49%" alt="The layout after Try to break it: long title refitted, dropped photo kept, colors repaired">
</p>
<p>
  <img src="docs/images/playground-mobile.jpg" width="320" alt="The Bloom playground stacked for a phone">
</p>

Reduced motion removes transforms, pauses ambient life, and stops the demo from autoplaying. Sound is natural, quiet, and off until asked for.

## Run the site and verify it

The showcase site is plain HTML, CSS, and ES modules:

```bash
cd docs
python3 -m http.server 4173
# open http://127.0.0.1:4173
```

There is no build, no package install, and no external network request at runtime. Fonts are self-hosted with their OFL licenses in `docs/assets/fonts/`.

The verifier drives Chromium through every interaction on desktop and mobile, measures the INP and CLS readouts, checks overflow at 390 and 1440 px, exports the PNG, and checks the demo assets:

```bash
# needs Playwright and ffmpeg on PATH
PLAYWRIGHT_PATH=/path/to/node_modules/playwright node scripts/verify-demo.mjs
```

Regenerate the screenshots, GIF, MP4, and poster in `docs/media/`:

```bash
node scripts/record-demo.mjs
```

## Design notes

Bloom is deliberately small. One standard, four references, one static site, two scripts. There is no framework, no analytics, no tracking, and no runtime service to keep alive.

The rules are written to be tested, not admired. A review produces PASS or BLOCK per rule, backed by a screenshot, a measurement, or a file path, and a single BLOCK fails the screen. If a claim cannot be evidenced, it is unproven, not passed.

## License

[Apache-2.0](LICENSE). Fonts are licensed under the SIL Open Font License; see `docs/assets/fonts/`.

Built by [kinda](https://kindafrontier.com).
