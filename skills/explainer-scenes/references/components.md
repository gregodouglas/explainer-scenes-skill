# Components

All `x, y` are centres, in pixels. Times are seconds from the start. Both kinds of picture use the same components.

```js
Kit.diagram({ title: 'Plain *accent*', subtitle, footer, size: [1200, 'fit'], loop: 6 }, d => { ... });  // looping GIF
```
The title block takes the top 160px. Keep 60px side margins. Every component returns a node, and verbs chain.
`size: [1200, 'fit']` (the default) sets the height to what the picture holds, with room for the footer; give a number instead only for a fixed height. Every diagram is centred across its width for you, so don't shift objects to centre them.

```js
Kit.scene({ title: 'Plain *accent*', chapter: [2, 9, 'Networking'], duration: 8 }, s => { ... });
```
`Kit.scene` is a 1920x1080 narrated scene. `chapter` is [number, total, label], optional. Below, `s` is either one.

## Whole layouts

For the four common shapes, give the content and the kit places everything: one size for every box, aligned columns, fitted bands, numbered arrows and the animation. A cell or step is `'Title'`, `[title, second line, icon]` or `{ title, sub, icon, color }`. Each returns its boxes and `get(title)`, so you can add a link of your own: `d.link(m.get('API'), m.get('Queue'))`.

```js
d.flow([['Push', 'to main', 'box'], ['Build', 'an image', 'gear'], 'Deploy'], { labels: ['webhook', 'image'] });
d.matrix({ cols: ['Ops', 'Devs'], rows: [['Phase 1', 'Q1'], ['Phase 2', 'Q2']], cells: [[a, b], [c, null]] });
d.tiers([{ title: 'Edge', note: 'public', items: [...] }, { title: 'App', items: [...] }], { links: [['Load balancer', 'API', 'HTTPS']] });
```
- `flow(steps, o)`: one row, or a snake of rows when the steps don't fit (four to a row at most; `cols` sets fewer). `labels` has one entry per arrow; the words sit above a sideways arrow. `numbered: false` drops the step badges, `zone: 'title'` puts a zone round it. A dot walks the steps.
- `matrix(o)`: `cells[row][col]`, `null` for an empty cell. `cols` are the heads, `rows` are `[title, note]` for a titled band round each row, and numbered rows get a timeline on the left that a dot walks, each row pulsing as it arrives. Leave out `rows` for a plain grid; `numbered: false` drops the timeline. `stack` (icon above the title) is on from three columns.
- `tiers(layers, o)`: a full-width band per layer, its name and note on the left, items centred in it. `links: [[from title, to title, label]]` draws numbered right-angle links between layers, labelled beside their last leg, and a dot walks them in order; without links each layer pulses in turn.
- The step badges number the arrows, so n steps get n - 1 numbers. A title keeps the full size up to about 18 characters in three columns; past that, `check` says which one brings its row's text down.
- In `tiers`, an item can have several links, and two items in one layer can be linked if they sit side by side (keep that link's label short).
- All three take `animate: false`, when you add a `d.sequence` of your own, and `color` for one colour throughout.

## Placing objects

For any other shape, don't work out positions by hand: positions typed one by one drift a few pixels apart and boxes end up in slightly different sizes. Put rows and columns on a grid, and fit zones to what they hold.

```js
const g = d.grid({ cols: 3, top: 300, rowH: 130 });   // defaults: left 100, right W - 100, gap 80, rowGap 80
d.box(g.cell(0, 0), { icon: 'server', title: 'API' }); // a cell in place of x, y, w, h: every box in the grid is one size
d.icon('database', ...g.at(2, 1), { label: 'db' });    // at(c, r) is [x, y], for objects placed by their centre
d.box(g.cell(0, 1, { span: 2 }), { title: 'Queue' });  // two columns wide; { rows: 2 } for two rows tall
d.zone({ around: [a, b, c], title: 'cluster' });        // the zone fits its contents: 30px round them, room for the title
```
- `gap` and `rowGap` are the space between cells: 80 fits a plain arrow, a step badge alone needs 140 across and 120 down, a worded label 200 or more. A cell is `(right - left - gap * (cols - 1)) / cols` wide: `g.w` gives it.
- `g.x(c)` and `g.y(r)` are column and row centres; `g.w` and `g.h` are the cell size. `rowH: [130, 200]` gives rows of different heights.
- The default left and right (100 and W - 100) leave room for a zone round the grid inside the 60px margin. When each row gets its own titled zone, set `rowGap` to 130 or more so the zones don't touch.
- `box`, `zone`, `browser` and `terminal` take a cell in place of `x, y, w, h`. `zone({ around, pad, solid })` takes objects, cells or other zones.
- An object placed within 16px of another's column or row is moved onto it, so near misses line up on their own. Objects lined up by an edge instead (left, right, top or bottom) stay put.
- Boxes of one size, or side by side in one row, share one title size and one second-line size, the smallest any of them needs. `check` says when one long title brings them all down.

## Objects

| Call | Notes |
|---|---|
| `s.box(x, y, w, h, {icon, title, sub, color, fill, stack, iconSize})` | The main building block: icon, title, short second line (`\n` for more). `stack: true` puts the icon on top |
| `s.person(x, y, look, {name, role, size})` | looks: ada ben chloe dev eun farah gus hana, or `{skin, hair, style, top, bg, glasses, beard}`; styles: short bun long bob curls bald hijab |
| `s.icon(name, x, y, {label, sub, size})` | size = width. Names: server (one flat unit) rack (three units: a machine or cluster) database laptop phone cloud globe key lock shield bug box (a package, pods) container (shipping container: a runtime or image) gear queue bucket (object storage) file mail chart bell clock check cross balancer chip (a CPU, agent or node process) |
| `s.tile(x, y, {icon \| svg, viewBox, label, size})` | White rounded tile. `svg` takes any markup, `viewBox` its size (24 by default) |
| `s.browser(x, y, w, h, {url, sidebar:{title,items}, table \| head+files \| svg})` | table: `{cols, rows, widths, rowH}`; a cell is text or `{pill, tone}`. files: `[['dir'\|'file', name, note]]`. `node.rows[i]` can be animated |
| `s.terminal(x, y, w, h, lines, {title, size})` | `"$ cmd"` typed, `"+ "` green, `"! "` red, `"# "` dim, else output. `node.play(t, from, to)` returns its end time |
| `s.code(x, y, w, {file, lines, diff})` | Height follows the lines. With `diff`, start lines with `+`, `-` or a space |
| `s.review(x, y, w, {title, n, file, add, del, look, by, status, tone})` | Change-request card, 216 high. `node.status.enter(t)` reveals the pill |
| `s.zone(x, y, w, h, {title, note, color, solid, dashed, titleAt})` or `s.zone({around: [objects], title, ...})` | Boundary behind other objects. With `around` it fits its contents. x, y is its centre, like every object, not its corner: a zone from x 60 to 1140 and y 200 to 600 is `zone(600, 400, 1080, 400)`. `solid` gives a coloured header. `titleAt: x` centres the title at x |
| `s.text(x, y, w, str, {size, align, weight, fill})` | Wrapped paragraph, w = line width |
| `s.badge(x, y, n, color)` | Number in a circle, when it isn't on a link |
| `s.pill(x, y, text, tone)` | tones: ok warn bad info plain |
| `s.label(x, y, text, {size, mono, fill})` | Loose text. Use sparingly |
| `s.node(x, y, svg, w, h)` | Anything else, drawn around 0,0 |

## Links

`s.link(a, b, {kind, from, to, bend, color, step, label})`
- kind: `flow` (dashed arrow that keeps moving, default in diagrams: "A sends to B"), `arrow` (solid, still), `line` (no head: "A is attached to B", such as a disk on a server), `road` (wide, for scenes).
- Sides are picked automatically; force them with `from`/`to`: left right top bottom. Without `bend` the link is straight, and when one object's centre lies within the other's side it is drawn straight across.
- `bend: true` makes right-angle turns. Where the middle leg goes:
  - both ends on left/right sides: a vertical leg halfway between them; both on top/bottom: a horizontal leg halfway.
  - both ends on the *same* side (`from: 'left', to: 'left'`): the leg runs 48px outside the further end (`bendOut` changes 48), so the link goes round, not through.
  - `bendAt: 300` puts the middle leg at x = 300 (left/right ends) or y = 300 (top/bottom ends). Use it to run a long link down an empty gutter between columns.
  - one end on a side, one on top or bottom: a single corner.
- `step: 3, label: 'save'` puts a numbered label on the link; `step` alone draws just the badge. Move it with `labelAt` (0 to 1), `labelDx`, `labelDy`. `\n` makes two lines. Leave at least 60px more space between objects than the label is wide, or it hides the arrow.
- `labelSide: 'left' | 'right'` puts the step badge on the line and the words to that side. Two parallel straight links (spread for you, or `shift: -40` and `shift: 40`) get this on their own: a vertical pair's labels go to the outside, a horizontal pair's above and below. Stagger them with `labelAt` (.38 and .62) so they don't sit level.
- Links that leave or reach one side of a node at the same point are spread 40px apart for you, in the order of their other ends so they don't cross: a fan-out from a load balancer, a request and its reply, several arrows into one queue. Bent links heading the same way also get their middle legs staggered. Leave `shift` off and let this happen.
- Two links that still share a channel read as one line; `check` reports it. Give one a different `to` side or a `bendAt`.
- `shift` (both ends), `shiftFrom` and `shiftTo` (one end) move an end sideways along its side by hand (positive is right on a top or bottom side, down on a left or right side), and switch off the spreading for that end; `shift: 0` pins it where it is. Don't shift an end that is already lined up: it moves off the straight line.
- `speed` sets the flow in px/s (60). `still: true` stops it.
- `.cycle({n, trips, label, color})` keeps dots moving round the loop without a seam: constant traffic.
- `s.sequence([link1, link2, ...])` sends one dot through the links in order, once per loop, and pulses each label and target. With n links and a loop of L seconds, step k (from 1) starts at about 0.2 + (k - 1) × (L - 0.5) / n seconds, so `--t` with that value shows the dot on step k.
- `.draw(t, dur)` draws it in (scenes).
- `.send(t, {dur, color, label, back, from, to, stay})` moves a dot along it. `{to: .3, stay: true}` stops it part way.
- `.gate(f)` puts a closed barrier at fraction f; then `.enter(t)`, `.open(t)`, `.close(t)`, `.shake(t)`. The arm needs about 110px to its right.

## Message flows

For protocols, logins and API calls: parties across the top, a dashed lifeline under each, messages stacked down the page in order. Copy pattern 4 in `assets/examples/diagrams.js`.

```js
const L = d.lanes([client, server], { top, gap });     // parties: boxes, icons or people, left to right
const m1 = L.msg(client, server, { step: 1, label: 'ClientHello', note: 'key share' });
const m2 = L.msg(server, client, { step: 2, label: 'ServerHello', reply: true });  // reply: dashed, grey
L.note('Both derive keys', { sub: 'ECDHE + HKDF' });  // work done in place, across all the lifelines
L.note('Wait 1 minute', { over: worker });           // on one party's lifeline; over: [a, b] spans two
L.group('encrypted', { color }, () => { L.msg(...); L.msg(...); });  // a zone around these messages
d.sequence([m1, m2, ...]);                             // the dot walks them in order
```
- Each `msg`, `note` and `group` goes one row lower; you never set a y. `L.space(px)` adds a gap, `L.y` is the next free y, `L.end(y)` stops the lifelines at y.
- `top` defaults to just below the parties; `gap` (26) is the space between rows. Set the canvas height after a first `check`: it says when there is empty space at the bottom.
- The label and note sit in the gap next to the sender, so they must fit the space between two neighbouring lifelines: about 380px with three parties at 1200 wide. Keep labels to the message name, notes to a few words.
- A message that skips a party is fine; the label stays beside the sender.
- `msg` returns a link, so `send`, `cycle` and `color` work as on any link. A message to its own sender is an error: use `note`.
- `group` covers only the parties its messages use, with the title between two lifelines (`titleAt: x` moves it).

## Verbs on any node

In a diagram, use only `pulse`, `shake`, `send`, `cycle` and gates that return to where they started. Anything that enters, exits or moves will jump when the loop restarts; `check` names it, and a dot still moving at the end of the loop with the time to start it by. `dim(0)` dims from the first frame. `check` also reports a loop where nothing moves for a long stretch, with the loop length to use.

`enter(t, 'up'|'left'|'right'|'pop'|'fade')`, `exit(t)`, `dim(t)`, `undim(t)`, `move(t, x, y, dur)`, `scale(t, to, dur)`, `pulse(t)`, `shake(t)`.
A node with no `enter` is visible from the start. Links don't follow a node that moves, so move things before their links are drawn.

For a deliberate overlap, such as a check badge on a tile, set `badge.over = tile` so `check` ignores it.

## Narration

`s.cue(t, 'sentence')` records what is said when. It isn't drawn; MP4 renders write the cues to an .srt file.

## Colours

`Kit.theme`: accent ink muted line card bg road navy, ok warn bad info (and `okBg` etc.), `chapters[]`, `brand` (SVG for the logo box), `footer`. A theme file (`scenes-theme.json`, `--theme`, `SCENES_THEME`) sets the same keys, with `logo` naming an SVG file in place of `brand`, and `preset` (`paper`, `slate`, `midnight`, `graphite`) to start from a built-in scheme. `Kit.isDark()` says whether the stage is dark; `Kit.onColor(c)` gives white or near-black text for a fill of colour `c`.
