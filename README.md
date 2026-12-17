# Bloom

**A universal design-engineering standard and installable skill for fluid, direct-manipulation interfaces.**

Bloom specifies how to build any surface where a person touches, drags, scrubs, zooms, resizes, reorders, drops, or edits live work: reorderable lists, kanban boards, calendars, timelines, interactive charts, spatial canvases, node graphs, block documents, website builders, spread studios, graphic editors, and native mobile or desktop apps. It pairs pure constraint solvers with velocity-preserving spring physics, rubber-band limits, hysteretic magnetic detents, quiet chrome, and stack adapters for Vanilla DOM, React/Vue/Svelte, Canvas/WebGL, SwiftUI, Reanimated, and Flutter.

Four promises hold together at once:

- **Zero effort to a credible result.** Intent goes in; a well-set result comes out on frame one, with no setup wizard.
- **Endless customization.** Every preset is a mutable seed recipe. No door locks after choosing a starting point.
- **Impossible to break, hard to make ugly.** A pure solver sits between the hand and the render, repairing collisions, bad contrast, runaway titles, and out-of-bounds geometry instead of scolding.
- **Tactile, living craft.** Velocity-preserving springs, rubber-band boundaries, directional light, honest materials across any product aesthetic, optional foley or haptics, and chrome that disappears at rest.

![Bloom showcase homepage](docs/images/hero-desktop.jpg)

## Watch all three reference studios

One locked-frame 30 fps Chromium capture across the live workbench: dragging a photograph plate through springing book text on the Open Spread, morphing layout and repairing five abuses on the Website canvas, and switching formats on the Poster stage.

![Bloom three-studio demo](docs/media/bloom-demo.gif)

[Live workbench](https://kindafrontier.github.io/bloom/#workbench) | [Demo video (MP4)](docs/media/bloom-demo.mp4)

## Three working studios

The site ships three zero-build, zero-dependency reference editors built strictly to the Bloom standard.

### 1. Open Spread (Continuous Spring Reflow)

A 60 fps HTML5 Canvas editorial spread where every single word rides a Hooke's law spring (`STIFF = 210, DAMP = 25`). Drag the limestone plate across either page to watch text part and flow around it on every frame, slide the column seam past its shut threshold to fold into one column, pull page margins, switch paper moods (Daylight Rag, Parchment, Evening Slate), or undo and watch every word glide back.

<p>
  <img src="docs/images/spread-desktop.jpg" width="49%" alt="Open Spread studio resting on a sunlit desk">
  <img src="docs/images/spread-reflow.jpg" width="49%" alt="Open Spread studio mid-reflow with floating plate micro-toolbar and words wrapping around the photograph">
</p>

### 2. Morphing Website Canvas (Landmark FLIP)

A live website at rest with zero permanent drag bars or wireframe cards. Hover reveals quiet hairline framing and direct handles. Reorder sections with a 1:1 GPU drag chip and 18-stop `linear(...)` spring settle, switch between Editorial, Monograph, and Gallery layouts while inner landmarks FLIP-morph across the grid, morph smoothly between Desktop and Phone frames, drop photographs onto either side of a paragraph, trigger a five-abuse stress repair, or Publish with a luminous edge sweep.

<p>
  <img src="docs/images/website-desktop.jpg" width="49%" alt="Morphing Website studio at rest with zero permanent drag chrome">
  <img src="docs/images/website-repaired.jpg" width="49%" alt="Website studio after Try to break it repaired white ink, neon brand color, runaway title, and cramped photo width">
</p>

<p>
  <img src="docs/images/website-mobile.jpg" width="320" alt="Morphing Website studio at 390 px mobile width">
</p>

### 3. Multi-Format Poster Studio (Container Queries + Export Parity)

Full-bleed studio mat with zero permanent right-hand inspector sidebar. One semantic document drives Square (1:1), Portrait (4:5), Story (9:16), Slide (16:9), and pixel-accurate PNG export. Drag the photograph to set its focal point across all four ratios, select the headline lockup for a burnished-brass selection frame, corner resize handle, magnetic snap hairlines, and an anchored floating micro-toolbar that vanishes during drags.

<p>
  <img src="docs/images/poster-selected.jpg" width="49%" alt="Poster studio showing burnished-brass selection frame and anchored floating micro-toolbar">
  <img src="docs/images/poster-story.jpg" width="49%" alt="Same semantic poster design rendered live in 9:16 Story ratio">
</p>

<p>
  <img src="docs/images/poster-export.png" width="360" alt="Full-resolution 1080 by 1080 PNG exported directly from the browser">
</p>

## What this repository contains

| Path | What it holds |
| --- | --- |
| [`SKILL.md`](SKILL.md) | Three adoption scopes (Tier 1 Tactile Surface, Tier 2 Fluid Workspace, Tier 3 Creative Studio), the Hard Floor, Ten Rules, six-phase build sequence, seven-layer architecture, kill-on-sight list, and review verdict template. |
| [`references/standard.md`](references/standard.md) | Tier scope matrix, universal invariants, discriminated-union gesture state machine contract, and full builder tests and BLOCK conditions. |
| [`references/solver-and-physics.md`](references/solver-and-physics.md) | 14 production TypeScript blueprints: velocity-tracking `AbortController` drag, hyperbolic rubber-band limits, velocity-preserving springs & flick projection, hysteretic magnetic detents, cursor-anchored zoom & inertial pan, timeline ripple solver, spatial node separation, split-tree seam solving, Hooke's law continuous springs, 18-stop `linear(...)` landmark FLIP, contrast & scrim repair, binary-search text fit, lowpass foley audio, and typed AI ops. |
| [`references/surfaces-and-adapters.md`](references/surfaces-and-adapters.md) | Concrete recipes for eight surface archetypes (documents, websites, graphics/slides, infinite canvases/node graphs, timelines/calendars, live charts/tables, kanban/lists/splits, scrubbers/controls) and five stacks (Vanilla DOM, React/Vue/Svelte zero-rerender drags, Canvas/WebGL, SwiftUI/UIKit, React Native/Flutter). |
| [`references/craft-and-atmosphere.md`](references/craft-and-atmosphere.md) | Five material worlds (Daylight Studio, Gallery Stone, Darkroom/Cinema, Swiss Utility, Living Sandbox), chrome restraint, foley/haptics calibration, and the stop test. |
| [`references/abuse-test.md`](references/abuse-test.md) | Forty-eight worst-case stress tests covering drags, flicks, rubber-band limits, detent hysteresis, cursor zoom, ripple collisions, multi-select, framework re-render isolation, idle CPU rest, INP, CLS, zoom, keyboard, and reduced motion. |
| [`scripts/bloom-audit.mjs`](scripts/bloom-audit.mjs) | Automated Chromium CLI audit checking real INP (< 100 ms), CLS (= 0), horizontal overflow (390 / 1440 / 200%), focus visibility, reduced motion, and CSS hygiene. |
| [`docs/`](docs/) | Zero-build static showcase site and three live reference studios. |

## Install the skill

Clone into your agent skills directory from GitHub:

```bash
git clone https://github.com/kindafrontier/bloom.git ~/.agents/skills/bloom
ln -sfn ~/.agents/skills/bloom ~/.claude/skills/bloom
```

Or from Frontier Git:

```bash
git clone https://git.kindafrontier.com/g/frontier/open/bloom.git ~/.agents/skills/bloom
ln -sfn ~/.agents/skills/bloom ~/.claude/skills/bloom
```

Works with Claude Code, Codex, and any agent harness reading `~/.agents/skills`.

Ask for it directly or by task:

> "Build this timeline editor to the Bloom standard with ripple push and magnetic detents."

> "Make this React kanban board feel fluid with zero re-renders during drag and velocity springs."

> "Audit this editor against Bloom and score all ten rules with measurements."

## The ten rules

![The ten rules](docs/images/rules.jpg)

Every rule is scored PASS or BLOCK against a concrete measurement, trace, or screenshot. One BLOCK stops the ship. Full criteria live in [`references/standard.md`](references/standard.md).

## Run locally and audit

Serve the showcase with any static file server (zero build step, zero runtime network calls, self-hosted OFL fonts):

```bash
python3 -m http.server 4173 --directory docs
# open http://127.0.0.1:4173
```

Run the automated Bloom audit CLI against any running editor URL:

```bash
PLAYWRIGHT_PATH=/path/to/node_modules/playwright \
  node scripts/bloom-audit.mjs http://127.0.0.1:4173
```

Run the full three-studio verification suite and regenerate captures:

```bash
PLAYWRIGHT_PATH=/path/to/node_modules/playwright node scripts/verify-demo.mjs --capture
PLAYWRIGHT_PATH=/path/to/node_modules/playwright node scripts/record-demo.mjs
```

## License

[Apache-2.0](LICENSE). Bundled fonts are licensed under the SIL Open Font License; see `docs/assets/fonts/`.

Built by [kinda](https://kindafrontier.com).
