---
name: explainer-scenes
description: Create and refine polished technical diagrams, animated as seamless looping GIFs for newsletters, docs and social posts, or as PNG, SVG and HTML. Covers architecture, request flows, "how X works", comparisons, pipelines, Kubernetes, networking and security diagrams with icons, people, numbered steps and flowing arrows. Use when the user asks for an animated diagram, a ByteByteGo-style or infographic-style explainer, an architecture visual, or wants an existing one changed. Also makes narrated 1920x1080 scenes as MP4.
metadata:
  version: "0.4.0"
compatibility: Any agent that can write files and run shell commands. Needs Node 22+ and Chrome, Chromium or Edge; ffmpeg for GIF and MP4. No npm packages, no network.
---

# Explainer diagrams

A diagram is one small JavaScript file. The kit supplies the artwork, arrows, looping motion and layout checks. That file is the source: keep it, because every later change is an edit to it.

Commands below use `$S` for the absolute path of `scripts/scenes.mjs`, in the folder that holds this SKILL.md. Write that full path in each command, or set `S=` first in the same command: many agent shells forget variables between commands. All commands print the output path and exit non-zero on failure; errors name the line in your file.

First time on a machine, run `node $S doctor`. It starts the browser for real and says whether Node, a browser and ffmpeg work, and what to set if not.

If `doctor` says BLOCKED, or a render says the browser could not start, your sandbox is stopping Chrome. Run `scenes.mjs` with permission to leave the sandbox (request escalation or approval for that command), or ask the user to run it or allow it. Don't write a substitute renderer: its fonts and measurements differ, so its stills and `check` results can't be trusted. `new` and `html` work inside a sandbox.

## Create

1. **Plan.** Read `references/diagrams.md`. Write the title and the numbered steps in words before choosing positions. Verify technical claims you aren't sure of.
2. **Write the file.** First pick the layout. Most pictures are one of four shapes, and for those the kit places everything: you write only the words.

   | The picture shows | Use | Start with |
   |---|---|---|
   | Steps in order: a pipeline, a request path, a how-to | `d.flow([steps], { labels })` | `node $S new my-diagram.js --kind flow` |
   | Rows by columns: phases by team (roadmap, migration), options by feature, before and after | `d.matrix({ cols, rows, cells })` | `--kind matrix` |
   | Layers stacked: architecture tiers, a network stack, and the links between them | `d.tiers([layers], { links })` | `--kind tiers` |
   | Who sends what to whom, in order: a protocol, a login, API calls | `d.lanes` | `--kind lanes` |

   Anything else (a hub with spokes, a numbered flow through zones, comparison panels): lay it out on a grid before typing any coordinates, `const g = d.grid({ cols: 3, top: 300, rowH: 130 })`, then `d.box(g.cell(col, row), {...})` for each box and `d.zone({ around: [boxes], title })` for each zone. Positions typed one by one drift apart and boxes end up in mixed sizes, and each slip costs a round of `check`. Place by hand only the odd object off the grid, such as a person or a database to one side. Then copy the closest picture from `assets/examples/diagrams.js`: a numbered flow with zones (pattern 1), a four-panel comparison (2), layers (3), a message flow (4), three options side by side in columns (5: comparing three protocols, APIs or strategies), or a plan over time (6, built with `d.matrix`). Copy the pattern's `panel` function rather than laying out panels yourself. Don't draw lifelines or message arrows by hand: `lanes` spaces them and `check` understands them. Leave out `size` (or give `[1200, 'fit']`): the kit fits the height to the picture and centres it. Components and the four layouts are in `references/components.md`.
3. **Check.** `node $S check my-diagram.js` reports overlaps, links running behind objects or doubling back through their own ends, links crossing zone titles, objects and labels on zone edges, text too wide, items in the margin, boxes in a row of nearly but not quite one size, arrows too short to show a line, zones overlapping or crowding their contents, empty space (a zone whose contents use under half of it or sit to one side, spare canvas at the sides, or at the bottom of a fixed height), anything that would jump when the loop restarts, and a loop that sits still too long. Each line says what to change. Add `--json` for structured output. Fix every line, then check again.
4. **Look.** `node $S still my-diagram.js -o look.png`, then open the PNG with your image-viewing tool and actually inspect it; rendering it is not looking. `check` compares boxes only; it can't see a label hiding a short arrow, a crowded corner or a confusing route. To see the motion, `node $S sheet my-diagram.js -o motion.png` shows six moments of the loop, each labelled with its time. If you have no way to view images, say so in your reply and ask the user to look. Either way, your final message says whether you looked at the still.
5. **Export.**
   ```bash
   node $S gif  my-diagram.js -o my-diagram.gif              # 20 fps, full width
   node $S gif  my-diagram.js -o small.gif --width 800       # for email
   node $S html my-diagram.js -o my-diagram.html             # sharp at any size, plays offline
   node $S svg  my-diagram.js -o my-diagram.svg              # still, editable
   ```
   With several pictures in one file, add `--scene N`. Deliver the GIF and the `.js` source together. Aim for under 2 MB in email: shorten the loop, lower `--fps` to 12, or reduce the width, in that order.

## Refine

Find the `.js` source first; if only a GIF or PNG exists, rebuild the source from it and say so. Then:

- Make the smallest edit that answers the request, and leave other positions alone. People notice when parts they liked move.
- "Too busy" means remove objects or split the picture, not shrink the text.
- "Hard to follow" usually means the reading order is unclear: put step 1 top left, run left to right then down, and cut crossing links.
- "Make it pop" or "more like X": change `Kit.theme`, spacing and contrast before adding objects.
- Run check and look again after every edit. Compare with the previous still, so a fix doesn't break something else.

## Principles

- Every arrow is a claim about who contacts whom. Get it right before making it pretty.
- Motion shows direction and order. If a moving part doesn't explain anything, hold it still.
- The still first frame has to make sense alone, since some mail apps never play the GIF.
- Use specific, invented data and example.com domains. Never put real hostnames, IPs or customer names in unless the user supplied them for this picture.

## Style

A user's house style lives in a theme file, so every diagram gets it without code: `scenes-theme.json` beside the diagram, or any file named by `--theme file.json` or `SCENES_THEME`. Every command prints `theme: <file>` when one applies.

```json
{ "preset": "midnight", "accent": "#0E7490", "logo": "logo.svg", "footer": "example.com · engineering newsletter" }
```

Colour presets: `paper` and `slate` (light), `midnight` and `graphite` (dark). When a diagram should always use one, write `{ "preset": "midnight" }` to `scenes-theme.json` beside it, so every later command (check, still, gif, a refine next week) picks it up without a flag; deliver that file with the `.js`. `--theme midnight` or `SCENES_THEME=midnight` is for a single run. The file's other keys override the preset's. When the user asks for a dark diagram or a different colour scheme, use a preset instead of setting colours in the diagram file, and don't hard-code `#fff` or other colours for cards and text: use `Kit.theme` keys so every preset works.
`logo` is an SVG file, relative to the theme, drawn in an 84x84 box at top right. `footer` is the default footer line; `footer: ''` in a diagram's options turns it off. Other keys are the `Kit.theme` colours below. For a one-off change, `Object.assign(Kit.theme, { accent: '#0E7490' })` at the top of the diagram file.

For product logos, use official SVG through `d.tile(x, y, { svg, viewBox, label })`; don't redraw them from memory. When the user names another publication as inspiration, match its clarity and pacing and keep this kit's own artwork, with no copied layouts, names or branding.

Missing icon: define it in the diagram file, `Kit.icons.robot = { w: 120, h: 120, svg: '...' }`, drawn from 0,0. Match the set: light from above, two or three tones. Gradients: `steel steelH dark screen gold blue teal coral violet green paper cloudg wood`, as `fill="url(#teal)"`. If it will be reused, add it to `assets/art.js`.

## Narrated scenes

For video, use `Kit.scene` (1920x1080, things enter over time). Read `references/storyboard.md`, copy from `assets/examples/delivery-app.js`, review with `node $S sheet`, export with `node $S mp4 ... [--audio voice.mp3]`.
