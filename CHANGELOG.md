# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.0] - 2026-12-17

### Added

- Whole layouts from content: `d.flow(steps, { labels })` for steps in order (a row, or a snake of rows),
  `d.matrix({ cols, rows, cells })` for rows by columns with titled bands and a numbered timeline, and
  `d.tiers(layers, { links })` for stacked layers with right-angle links between them. Each places every box,
  numbers and animates the arrows, and returns `get(title)` for links of your own. `d.flow` puts as many steps in a
  row as their words allow.
- `scenes new file.js --kind flow|matrix|tiers|lanes` copies a starter built on that layout. SKILL.md opens step 2
  with a table for picking one.
- `d.grid({ cols, top, rowH, gap, rowGap })` places rows and columns for every other shape: `d.box(g.cell(c, r), {...})`
  gives every box in the grid one size on shared columns, and `g.at(c, r)` places icons and people by centre. `box`,
  `zone`, `browser` and `terminal` take a cell in place of `x, y, w, h`.
- `d.zone({ around: [objects], title })` fits a zone to its contents, with room for its title.
- `size: [1200, 'fit']`, now the default, sets a diagram's height to what it holds, with room for the footer, and
  every diagram is centred across its width. The examples, starters and README samples use it.
- Objects placed within 16px of another's column or row are moved onto it, so small slips line up without a
  `check` round. Objects lined up by an edge stay put.
- Links that leave or reach one side of an object at the same point are spread 40px apart, ordered by their other
  ends so they don't cross, and bent links heading the same way get staggered middle legs. A fan-out from a load
  balancer or a request and reply pair no longer needs `shift`. `shift: 0` pins an end.
- Boxes of one size, or side by side in one row, now share one title size and one second-line size, so one long
  title no longer leaves its row in mixed sizes. `check` says when that title brings the whole row below 22px.
- `check` reports boxes in a row or column of nearly one size, arrows too short to show a line, zones that overlap
  or reach into the margin, and zone contents crowding an edge or sitting off centre.
- Pattern 6 in `assets/examples/diagrams.js`: a plan over time (roadmap, migration, rollout), phases down the page
  as bands and teams across as columns, built with `d.matrix`.

### Changed

- SKILL.md tells agents to pick one of the whole layouts first, and otherwise to place rows and columns with
  `d.grid` and fit zones with `zone({ around })` instead of working out positions by hand.
- A box without a title is an error instead of a box that says "undefined".
- `check` measures left-aligned and centred `d.text` by its words, not its full width.
- Patterns 1 and 5 and two README samples fixed where the new checks found small misalignments. README images
  re-rendered.

## [0.3.1] - 2026-12-17

### Fixed

- `doctor` reported the browser BLOCKED when Chrome rendered its test page but then crashed while shutting down
  (seen with an unusual HOME), although every render worked. It now goes by whether the page rendered.

## [0.3.0] - 2026-12-16

### Added

- A plugin marketplace (`.claude-plugin/marketplace.json`), so Claude Code installs the skill with
  `/plugin install explainer-scenes --marketplace gregodouglas/explainer-scenes-skill`. Its version is kept in sync
  with the others by `tests/version.sh` and `release.sh`.

### Changed

- README: how to update and uninstall for each install method (the Windows uninstall is run in CI), PowerShell use,
  what it costs (nothing: local, no network), typical GIF size and render time, a real `check` output, where narration
  audio comes from, and which agents were tested. Repository layout and "What's inside" are merged.

## [0.2.0] - 2026-12-16

### Added

- Message flows: `d.lanes(parties)` draws a lifeline under each party, and `msg`, `note` and `group` stack
  numbered messages down the page with no y positions to set. Labels sit beside the sender; groups cover only the
  parties they use, with the title between lifelines. Pattern 4 in `diagrams.js` (OAuth sign-in with PKCE).
- `check` reports lifelines crossing a zone title, objects sitting on a lifeline, message labels and notes too wide
  for their gap, and a lot of empty canvas at the bottom of a diagram (with the height to use).
- `check` reports empty space: a zone whose contents use under half its width or height (with the size to use), a
  zone whose contents sit to one side, a zone with nothing in it, and a picture off centre (with the shift to use).
- Theme files: `scenes-theme.json` beside a diagram, `--theme file.json` or `SCENES_THEME` sets the accent and other
  colours, a logo (an SVG file) and a default footer for every diagram, with no code in the diagram file. Unknown
  keys, a missing logo and bad JSON are refused with the reason.
- `lanes.note(str, { over })`: over one party puts the note on its lifeline; over `[a, b]` spans them. With no `over`,
  a note that would cover a lifeline widens to span them all instead of sitting on the middle one.
- `--out` works like `-o`; an unknown option is refused instead of ignored.
- `check` reports two links that run along the same line (a shared channel or the last stretch into one side of a
  node), which read as one arrow.
- `check` ends with a count of problems, so a piped or chained run can't be mistaken for a pass; flags a footer
  crowded against the picture; and a box whose text is too wide names the line and the box width that fits.
- `check` reports what would jump when a diagram's loop restarts (anything not back to its first-frame state, a dot
  still moving at the end, with the time to start it by) and a loop where nothing moves for a long stretch.
- `check` protects a zone's note like its title, and reports a label that hides most of a short arrow (with how
  far to move the objects apart). Found by drawing the README's hero with the skill.
- README: an animated hero of how the skill works, drawn with the skill; a gallery of diagrams fresh agents made from
  one-line prompts, with their source and prompts in `docs/samples/`; GitHub alerts and collapsible sections.
- `dim(0)` dims from the first frame instead of fading in after the restart, which flashed once per loop.
- `sheet` of one picture shows six moments in a 3x2 grid, each labelled with its time, at twice the size.
- `labelSide: 'left' | 'right'` puts a link's step badge on the line and the words to one side. Shifted straight
  pairs get it automatically: labels go to the outside (vertical) or above and below (horizontal).
- Zones take `titleAt` to centre the title at an x.
- Pattern 5 in `diagrams.js`: three options side by side in 350px columns (polling, long polling, WebSocket), with
  step badges on the links, a numbered key under each panel, and one shared event so the motion shows the difference.
- A dot with a label (`send(t, { label })`) draws above step badges instead of sliding under them.
- `d.text` with `mono: true` wraps by the mono font's widths (it measured the sans font, so mono lines ran past their
  width), and `check` reports a word too long to wrap, with the width that fits.
- Colour presets: `paper` and `slate` (light), `midnight` and `graphite` (dark), in `assets/themes/`. Use one with
  `--theme midnight` or `SCENES_THEME=midnight`, or start a theme file from one with `"preset": "midnight"` and
  override keys on top. Shown in the README.
- Dark stages work: text on badges, step numbers, dots and solid zone headers is white or near-black by contrast with
  the fill; icons get a faint light outline and lighter dark metals; shadows turn black and stronger; zone tints are
  stronger; link labels, tiles, windows and code cards take `theme.card`, `soft` and `line` instead of white; code
  colours switch to a dark palette. `Kit.isDark()` and `Kit.onColor(c)` are exported.
- A link crossing a zone's title gets a `titleAt` value that is clear of every link, or, when links cross the whole
  top of the zone, says so and suggests a shorter title or a `d.label` inside.
- Windows: `install.ps1` links the skill with directory junctions (no admin rights), and CI runs the whole test
  suite and the installer on Windows.
- `scenes.mjs --version`, and `doctor` prints the version. The version lives in `SKILL.md` (`metadata.version`),
  `plugin.json` and the changelog, and `tests/version.sh` fails when they disagree.
- `release.sh` cuts a release (bump, changelog date, tests, commit, tag, push), and a tag workflow publishes the
  GitHub release with that version's changelog section. Git hooks refuse a skill change without a changelog entry,
  a hand-edited version, and a tag that doesn't match its version.
- `tests/cold/`: cold-test evals. `run.sh <codex|claude>` gives a fresh agent each fixed prompt (`cdn`, `webhook`,
  and a `refine` task with a fixture) and `score.mjs` scores it from the transcript and a re-run of `check`:
  real CLI or improvised renderer, check rounds, final check, GIF size, per-prompt expectations, objects moved,
  whether it looked at the still and said so, time and cost. Harness errors are reported apart from skill failures.

### Fixed

- The starter no longer set `Kit.theme.accent`, which overrode the accent of any theme file. Its objects are spread
  out so the first label no longer covers most of its arrow.

## [0.1.0] - 2026-12-15

First release.

### Added

- `explainer-scenes` Agent Skill: looping animated diagrams (GIF, PNG, SVG, HTML) and narrated 1920x1080 scenes (MP4
  with SRT), from one plain JavaScript file per picture. No npm dependencies.
- `scenes.mjs doctor` reports Node, browser and ffmpeg, and what to set when one is missing. It launches the browser
  for real, so it reports `BLOCKED` inside a sandbox that stops Chrome.
- A browser that exits before it is ready (an agent sandbox, usually) now gives the signal and tells the agent to ask
  for escalation rather than build its own renderer. `config-snippets/codex.rules` lets Codex CLI run `scenes.mjs`
  outside its sandbox; the README covers sandboxes per agent.
- `check` reports links that double back through their own ends, links crossing a zone title, objects covering a zone
  title, and objects or labels sitting on a zone edge. Each message says what to change; margin messages say by how
  many pixels and which edge.
- `bendAt` and `bendOut` link options to place the middle leg of a bent link.
- Third diagram pattern, layers (`What's under a container?`), in `assets/examples/diagrams.js`.
- `tests/run.sh`, CI on Ubuntu, `install.sh`, Claude Code plugin manifest.

### Changed


- Runtime errors in a diagram file name its line and column (`file.js:3:32`); syntax errors print the message as well
  as the line.
- Browser discovery covers Chrome, Chromium, Edge and Brave on macOS, Linux (PATH, snap) and Windows (Program Files,
  LocalAppData), plus Playwright and Puppeteer caches. `FFMPEG` overrides the ffmpeg path.
- The kubectl example draws controllers, scheduler and kubelet calling the API server, which is who opens the
  connection, instead of the API server calling them.

### Fixed

- A bent link with both ends on the same side (`from: 'left', to: 'left'`) ran back through its target; it now goes
  round the outside.
- `new` copied the starter with owner-only permissions.
