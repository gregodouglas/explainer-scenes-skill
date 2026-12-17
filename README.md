# explainer-scenes-skill

**An [Agent Skill](https://agentskills.io) that lets coding agents draw clean, animated technical diagrams: looping GIFs
for newsletters, docs and social posts, plus PNG, SVG, a self-contained HTML player, and narrated MP4.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 22+](https://img.shields.io/badge/node-22%2B-339933.svg)](skills/explainer-scenes/scripts)
[![No npm install](https://img.shields.io/badge/dependencies-none-1f2937.svg)](skills/explainer-scenes)
[![Tests](https://github.com/gregodouglas/explainer-scenes-skill/actions/workflows/test.yml/badge.svg)](https://github.com/gregodouglas/explainer-scenes-skill/actions/workflows/test.yml)

<p align="center">
  <img src="docs/img/how-it-works.gif" width="640" alt="How explainer-scenes works: you ask a coding agent, it writes diagram.js, check renders it in headless Chrome and returns a fix list, the agent looks at a still, then exports GIF, HTML, PNG and SVG">
  <br>
  <sub>This diagram was made with the skill: <a href="docs/samples/how-it-works.js"><code>docs/samples/how-it-works.js</code></a>, 21 lines.</sub>
</p>

You don't run it yourself: you install it, then ask your coding agent for a diagram in plain words ([Use](#use)). It
works with any agent that can write files and run shell commands: tested with Claude Code (Sonnet and Opus models)
and Codex CLI; opencode, Devin CLI and the Deep Agents CLI read the same folder, and an agent with no skill support
can follow `SKILL.md` directly. One folder, plain Markdown, one Node script. It runs entirely on your machine: no
network, no API keys, no cost beyond your agent's own usage.

## Why

Agents describe architectures well but draw them badly: hand-written SVG overlaps, arrows point at nothing, and the
agent can't see it. This skill gives the agent ready-made components (boxes, icons, people, zones, numbered links,
flowing arrows, message flows that lay themselves out) and a closed loop: `check` renders the diagram in headless
Chrome and names each problem with the fix, the agent fixes them, looks at a still, and exports. Every frame is a
function of time, so the still, the GIF and the HTML player always match.

## Gallery

These were made by fresh agents (Claude Sonnet) from a one-line prompt each, with no other help. The source of each
is in [`docs/samples/`](docs/samples), with the prompt in its first lines.

| Message flow | Comparison |
|---|---|
| ![Webhook retries: a sender posts to a receiver, gets a 500 and a 503, waits 1 then 5 minutes, and the third try gets 200 OK](docs/img/webhook-retries.gif) | ![REST, GraphQL and gRPC side by side: two round trips, one round trip, and two calls on one connection](docs/img/rest-graphql-grpc.gif) |
| *"...how webhook delivery with retries works"* | *"...comparing REST, GraphQL and gRPC side by side"* |
| ![A CDN cache hit served from the edge, and a cache miss fetched from the origin](docs/img/cdn-hit-miss.gif) | ![An order flowing from shopper to API to queue to warehouse](docs/img/place-an-order.gif) |
| *"...how a CDN serves a web page, both a cache hit and a cache miss"* | *Refine: "step 3 should go to the queue, not the database"* |

And the six patterns that ship with the skill, in [`assets/examples/diagrams.js`](skills/explainer-scenes/assets/examples/diagrams.js):

| Numbered flow | Comparison panels |
|---|---|
| ![kubectl apply, seven steps, a dot walking each step](docs/img/kubectl-apply.gif) | ![Four load-balancing strategies in four panels](docs/img/load-balancing.gif) |
| **Layers** | **Message flow** |
| ![A container's app and files above, the runtime, and the shared Linux kernel below](docs/img/layers.png) | ![OAuth sign-in between browser, app and auth server in eight numbered messages](docs/img/message-flow.png) |
| **Three columns** | **Roadmap** |
| ![Polling, long polling and WebSocket side by side: one new message reaches each browser at a different time](docs/img/three-columns.gif) | ![A move to Kubernetes in four phases, with what the platform, app and security teams do in each](docs/img/roadmap.gif) |

## What `check` catches

Each line `check` prints names the objects and says what to change, often with the number to use. It exits 1 and ends
with a problem count. A first draft might get:

```text
1. Where does a *request* go? (4s):
   box "API": "HTTP/2, protobuf" is 53px too wide even at the smallest text size: shorten it, or make the box 280 wide, or set a smaller iconSize
   label 1 query @600,390 hides most of its link (29px of a 152px arrow shows): move the objects about 40px further apart, or shorten the label
   a dot on link API HTTP/2, protobuf @400,390 -> Database primary @800,390 runs from 3.2s to 4.2s, past the 4s loop, so it jumps when the GIF restarts: start it by 2.85s, shorten dur, or set loop longer
   nothing moves for 3.2s of the 4s loop, so the GIF looks frozen: set loop to about 3, or spread the motion across the loop
   the footer is only 14px below the picture: set the height in size to about 630, or use size: [1200, 'fit']
5 problems: fix each one and run check again (exit code 1)
```

It looks for:

- **Layout**: overlaps, objects in the margin, text too wide for its box, labels and objects on a zone edge or over a
  zone title, boxes in a row of nearly one size, zones overlapping. Objects a few pixels out of line are lined up for you,
  and links leaving one side of an object at one point are spread apart.
- **Arrows**: links running behind objects, doubling back through their own ends, crossing a zone title, two links
  merging into one line, labels that hide most of a short arrow, and arrows too short to show a line.
- **Message flows**: labels too wide for the gap between lifelines, lifelines crossing a title, objects on a lifeline.
- **Space**: a zone mostly empty or lopsided, spare canvas at the sides, and with a fixed height, spare canvas at the
  bottom or a footer crowding the picture. The picture is centred for you, and `size: [1200, 'fit']` (the default)
  fits the height to it.
- **Motion**: anything that would jump when the GIF loops back to the start, a dot still moving at the end of the
  loop, and long stretches where nothing moves.

> [!NOTE]
> `check` measures; it doesn't judge. A route can pass every check and still confuse a reader, so the workflow
> always ends with the agent looking at a still, and its final message says whether it did.

## Requirements

| Need | For | Notes |
|---|---|---|
| Node 22+ | everything | no `npm install`; uses the built-in WebSocket |
| Chrome, Chromium or Edge | everything but `new` and `html` | found automatically on macOS, Linux and Windows, or set `CHROME` |
| ffmpeg | `gif`, `mp4` | set `FFMPEG` if it isn't on the PATH |

A GIF takes 5 to 15 seconds to render; at 800px wide most come out between 0.4 and 0.9 MB (keep email GIFs under 2 MB).

macOS: `brew install ffmpeg` plus any Chrome. Linux: `apt install ffmpeg chromium`. Windows: `winget install Gyan.FFmpeg`
plus Chrome or the built-in Edge. Then run
`node skills/explainer-scenes/scripts/scenes.mjs doctor` to see what was found.

> [!IMPORTANT]
> **Sandboxed agents.** Rendering starts headless Chrome, which agent sandboxes often block. `doctor` launches the
> browser for real and reports `BLOCKED` when that happens, and every render fails with a message telling the agent
> to ask you for permission to run that command outside the sandbox, instead of improvising its own renderer.

<details>
<summary>Letting <code>scenes.mjs</code> run outside the sandbox, per agent</summary>

| Agent | What to do |
|---|---|
| Codex CLI (macOS) | Chrome can't start in the `workspace-write` sandbox, even with `--no-sandbox`. Interactive: approve the escalation when asked. To skip the prompt, and for `codex exec` (which rejects approval requests), copy [`config-snippets/codex.rules`](config-snippets/codex.rules) to `~/.codex/rules/explainer-scenes.rules` and replace `SKILL_DIR` with the skill's path; `install.sh` prints the finished line. |
| Claude Code | Works with the default permissions. If you enable its sandbox, exclude the `scenes.mjs` command from it or approve it. |
| Others | Allow the command to run unsandboxed, or render it yourself: `node <skill>/scripts/scenes.mjs gif my-diagram.js`. |

</details>

## Install

**Claude Code, as a plugin** (updates with `/plugin update`):

```text
/plugin install explainer-scenes --marketplace gregodouglas/explainer-scenes-skill
```

On Claude Code before 2.1.275: `/plugin marketplace add gregodouglas/explainer-scenes-skill`, then
`/plugin install explainer-scenes@explainer-scenes`.

**For you, in every project, any agent** (symlinks, so `git pull` updates the skill):

```sh
git clone https://github.com/gregodouglas/explainer-scenes-skill.git
cd explainer-scenes-skill
./install.sh    # links into ~/.claude/skills and ~/.agents/skills, then runs doctor
```

On Windows, in PowerShell (directory junctions, so no admin rights or Developer Mode needed):

```powershell
git clone https://github.com/gregodouglas/explainer-scenes-skill.git
cd explainer-scenes-skill
powershell -ExecutionPolicy Bypass -File install.ps1
```

**For a team repository**: copy `skills/explainer-scenes/` into the repository's `.agents/skills/` (or
`.claude/skills/` for Claude Code) and commit it. To update, copy it again from a newer release.

**Version, update, uninstall.** `node <skill>/scripts/scenes.mjs --version` prints the version you have;
[releases](https://github.com/gregodouglas/explainer-scenes-skill/releases) list what changed.

| Installed with | Update | Uninstall |
|---|---|---|
| plugin | `/plugin update explainer-scenes` | `/plugin uninstall explainer-scenes` |
| `install.sh` | `git pull` in the clone | `rm ~/.claude/skills/explainer-scenes ~/.agents/skills/explainer-scenes` (removes the links only), then delete the clone |
| `install.ps1` | `git pull` in the clone | `cmd /c rmdir "$HOME\.claude\skills\explainer-scenes"` and the same for `.agents` (removes the junctions only), then delete the clone |

<details>
<summary>Where each agent looks for skills</summary>

| Agent | User-level | Project-level |
|---|---|---|
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Codex CLI | `~/.agents/skills/` | `.agents/skills/` |
| opencode | `~/.claude/skills/`, `~/.agents/skills/`, `~/.config/opencode/skills/` | `.opencode/skills/` |
| Devin CLI | `~/.agents/skills/` | `.agents/skills/` |
| Deep Agents CLI | `~/.agents/skills/` | `.agents/skills/` |

</details>

> [!TIP]
> **Agents without skill support**: put the folder anywhere in the repository and add one line to that project's
> agent instructions file (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, ...):
> *For technical diagrams, animated or still, follow `path/to/explainer-scenes/SKILL.md`.*

## Use

Ask in plain words:

> Make an animated diagram of how our checkout request reaches the payment provider, for the newsletter.
>
> Draw a four-panel comparison of cache-aside, write-through, write-back and read-through.
>
> In `docs/diagrams/deploy.js`, step 3 should go to the queue, not the database.

Or by hand:

```sh
S=skills/explainer-scenes/scripts/scenes.mjs
node $S new my-diagram.js                         # small working starter
node $S new my-diagram.js --kind matrix           # or flow, tiers, lanes: the kit places everything
node $S check my-diagram.js                       # fix every line it prints
node $S still my-diagram.js -o look.png           # look at it
node $S sheet my-diagram.js -o motion.png         # six moments of the loop, with times
node $S gif my-diagram.js -o my-diagram.gif --width 800
node $S html my-diagram.js -o my-diagram.html     # offline player, sharp at any size
```

In PowerShell, set it with `$S = "skills/explainer-scenes/scripts/scenes.mjs"`; the `node $S ...` lines are the same.

Narrated 1920x1080 scenes export as MP4 with `node $S mp4 scenes.js --audio voice.mp3`. The voice track is yours
(recorded, or from any text-to-speech tool); the skill times the scenes and writes the captions as an `.srt` file.

### Colour schemes

Four built-in presets, two light and two dark, on top of the default look used everywhere else on this page. Pick one per run, or for a whole folder:

```bash
node $S gif my-diagram.js --theme midnight        # one run
echo '{ "preset": "midnight" }' > scenes-theme.json # every diagram in this folder, every run
```

<p align="center">
  <img src="docs/img/presets.png" width="720" alt="The same cache diagram in the four presets: paper (warm light), slate (cool light), midnight (dark navy) and graphite (dark grey)">
  <br>
  <sub><code>paper</code> and <code>slate</code> (top), <code>midnight</code> and <code>graphite</code> (bottom).</sub>
</p>

On a dark preset, text on coloured badges and panel headers switches to dark when the colour is light, icons get a
faint outline, and shadows turn black so they still show.

### House style

Put a `scenes-theme.json` beside your diagrams (or pass `--theme`, or set `SCENES_THEME`) and every diagram gets your
colours, logo and footer with no code. Start from a preset and change what you like:

```json
{ "preset": "midnight", "accent": "#22D3EE", "logo": "logo.svg", "footer": "example.com · engineering newsletter" }
```

## How it's tested

- **[`tests/run.sh`](tests/run.sh)**: every example and sample must pass `check`; every export runs; each error
  message and check has a case with a deliberate mistake. Runs in CI on Ubuntu and Windows.
- **[`tests/cold/`](tests/cold)**: cold-test evals. A fresh agent gets a fixed prompt in an empty folder and is scored
  from its transcript and a re-run of `check`: real CLI or improvised renderer, check rounds, final check, GIF size,
  whether it looked at the still. Most fixes in the [changelog](CHANGELOG.md) came from watching these runs.

## Known limits

- An arrow doesn't follow a box that moves, and anything that enters, exits or moves would jump when the GIF restarts.
  So looping diagrams keep objects in place and show activity with moving dots, pulses and gates; `check` reports
  anything else.
- MP4 export of several scenes needs them all the same size; otherwise export with `--scene N`.
- Fonts (Plus Jakarta Sans, JetBrains Mono) are bundled Latin subsets.
- Tested on macOS, and in CI on Linux and Windows (Git Bash for the tests, PowerShell for the installer).

## Repository layout

```
skills/explainer-scenes/   the skill: copy or link this folder
  SKILL.md                 the create-and-refine workflow and rules the agent follows
  scripts/scenes.mjs       the CLI: new, check (--json), still, sheet, gif, svg, html, mp4, doctor, --version
  assets/kit.js, art.js    components, links, timeline and checks; 25 icons, 8 people, a road gate
  assets/themes/           colour presets: paper, slate, midnight, graphite
  assets/examples/         six diagram patterns, three narrated scenes, a catalog of every asset
  references/              component API, diagram design rules, storyboarding (loaded on demand)
docs/samples/              the README's diagrams, as source
docs/img/                  the README's renders
tests/run.sh               regression tests (examples, samples, exports, error messages, guards)
tests/cold/                cold-test evals: fresh agents on fixed prompts, scored
install.sh, install.ps1    user-level install (symlinks or junctions, plus doctor)
release.sh                 the only way to change the version: bump, changelog, test, tag, push
.githooks/                 changelog and version guards (enabled by tests/run.sh)
```

## Credits

Fonts: [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) and
[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), both under the SIL Open Font License 1.1 (license files
in [`assets/fonts/`](skills/explainer-scenes/assets/fonts/)). All artwork, icons, people and sample diagrams are original
to this project and covered by its MIT license.

## License

[MIT](LICENSE) © 2026 Gregory Douglas. The bundled fonts keep their own OFL license.
