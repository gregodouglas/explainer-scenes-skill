# explainer-scenes-skill

**An [Agent Skill](https://agentskills.io) that lets coding agents draw clean, animated technical diagrams: looping GIFs
for newsletters, docs and social posts, plus PNG, SVG, a self-contained HTML player, and narrated MP4.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 22+](https://img.shields.io/badge/node-22%2B-339933.svg)](skills/explainer-scenes/scripts)
[![No npm install](https://img.shields.io/badge/dependencies-none-1f2937.svg)](skills/explainer-scenes)

Works with any agent that can write files and run shell commands: Claude Code, Codex CLI, opencode, Devin CLI, the
Deep Agents CLI, or an agent with no skill support at all. One folder, plain Markdown, one Node script.

| Numbered flow | Comparison panels |
|---|---|
| ![kubectl apply, seven steps, a dot walking each step](docs/img/kubectl-apply.gif) | ![Four load-balancing strategies in four panels](docs/img/load-balancing.gif) |

*Both are 800px GIFs straight from [`assets/examples/diagrams.js`](skills/explainer-scenes/assets/examples/diagrams.js).*

## Why

Agents can describe an architecture well but draw it badly: hand-written SVG overlaps, arrows point at nothing, and
there is no way for the agent to see that. Animated explainers (a dot walking the steps, traffic flowing between
servers) are even further out of reach.

This skill gives the agent a small kit and a closed loop. A diagram is one short JavaScript file built from ready-made
components: boxes, icons, people, zones, numbered links, flowing arrows, and message flows (lifelines with numbered
messages, for protocols and API calls) that lay themselves out. A checker renders it in headless Chrome and
reports, with the fix to make, every overlap, link that runs behind an object or crosses a zone title, label sitting on
an edge, and line of text too wide for its box. The agent fixes those, looks at a still, and exports.

Every frame is a pure function of time, so the still, the GIF and the HTML player always match, and loops are seamless.

## What's inside

- **`SKILL.md`**: the create-and-refine workflow and the rules (arrows are claims, first frame stands alone, no real
  hostnames).
- **`scripts/scenes.mjs`**: one CLI. `new`, `check` (with `--json`), `still`, `sheet`, `gif`, `svg`, `html`, `mp4`,
  `doctor`. Exits non-zero on failure; errors name the line in the diagram file.
- **`assets/kit.js`, `assets/art.js`**: components, links, timeline, layout check; 25 icons, 8 people, a gate.
- **`assets/examples/`**: four diagram patterns (numbered flow, comparison panels, layers, message flow), three
  narrated scenes, and a catalog of every asset.
- **`references/`**: component API, diagram design rules, storyboarding for narrated video.

## Requirements

| Need | For | Notes |
|---|---|---|
| Node 22+ | everything | no `npm install`; uses the built-in WebSocket |
| Chrome, Chromium or Edge | everything but `new` and `html` | found automatically on macOS, Linux and Windows, or set `CHROME` |
| ffmpeg | `gif`, `mp4` | set `FFMPEG` if it isn't on the PATH |

macOS: `brew install ffmpeg` plus any Chrome. Linux: `apt install ffmpeg chromium`. Run
`node skills/explainer-scenes/scripts/scenes.mjs doctor` to see what was found.

### Sandboxed agents

Rendering starts headless Chrome, which needs system services that agent sandboxes often block. `doctor` launches the
browser for real and reports `BLOCKED` when that happens, and every render fails with a message telling the agent to
ask for escalation instead of improvising. Allow `node .../scenes.mjs` to run outside the sandbox:

| Agent | What to do |
|---|---|
| Codex CLI (macOS) | Chrome can't start in the `workspace-write` sandbox, even with `--no-sandbox`. Interactive: approve the escalation when asked. To skip the prompt, and for `codex exec` (which rejects approval requests), copy [`config-snippets/codex.rules`](config-snippets/codex.rules) to `~/.codex/rules/`; `install.sh` prints the line with your path. |
| Claude Code | Works with the default permissions. If you enable its sandbox, exclude the `scenes.mjs` command from it or approve it. |
| Others | Allow the command to run unsandboxed, or render it yourself: `node $S gif my-diagram.js`. |

## Install

**For you, in every project** (symlinks, so `git pull` updates the skill):

```sh
git clone https://github.com/gregodouglas/explainer-scenes-skill.git
cd explainer-scenes-skill
./install.sh    # links into ~/.claude/skills and ~/.agents/skills, then runs doctor
```

**For a team repository**: copy `skills/explainer-scenes/` into the repository's `.agents/skills/` (or
`.claude/skills/` for Claude Code) and commit it.

| Agent | User-level | Project-level |
|---|---|---|
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Codex CLI | `~/.agents/skills/` | `.agents/skills/` |
| opencode | `~/.claude/skills/`, `~/.agents/skills/`, `~/.config/opencode/skills/` | `.opencode/skills/` |
| Devin CLI | `~/.agents/skills/` | `.agents/skills/` |
| Deep Agents CLI | `~/.agents/skills/` | `.agents/skills/` |

**Agents without skill support**: put the folder anywhere in the repository and add one line to that project's agent
instructions file (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, ...):

> For technical diagrams, animated or still, follow `path/to/explainer-scenes/SKILL.md`.

## Use

Ask in plain words:

> Make an animated diagram of how our checkout request reaches the payment provider, for the newsletter.
>
> Draw a four-panel comparison of cache-aside, write-through, write-back and read-through.
>
> In `docs/diagrams/deploy.js`, step 3 should go to the queue, not the database.

By hand:

```sh
S=skills/explainer-scenes/scripts/scenes.mjs
node $S new my-diagram.js                         # small working starter
node $S check my-diagram.js                       # fix every line it prints
node $S still my-diagram.js -o look.png           # look at it
node $S gif my-diagram.js -o my-diagram.gif --width 800
node $S html my-diagram.js -o my-diagram.html     # offline player, sharp at any size
```

| Layers | Message flow |
|---|---|
| ![Layers pattern: a container's app and files above, the runtime, and the shared Linux kernel below](docs/img/layers.png) | ![Message flow: OAuth sign-in between browser, app and auth server in eight numbered messages](docs/img/message-flow.png) |

## Known limits

- `check` compares boxes. It can't judge visual balance or a confusing route, so the workflow always ends with a look
  at a still.
- Links don't follow a node that moves. In a looping diagram, anything that enters, exits or moves jumps when the loop
  restarts, so diagrams use only pulses, dots and gates.
- MP4 export of several scenes needs them all the same size; otherwise export with `--scene N`.
- Fonts (Plus Jakarta Sans, JetBrains Mono) are bundled Latin subsets.
- Tested on macOS and Linux. Windows paths are handled but not tested.

## Repository layout

```
skills/explainer-scenes/   the skill: copy or link this folder
  SKILL.md                 workflow and rules the agent follows
  scripts/scenes.mjs       the CLI
  assets/                  kit, artwork, player page, starter, examples, fonts
  references/              detail loaded on demand
tests/run.sh               regression tests (examples, exports, error messages, guards)
tests/cold/                cold-test evals: fresh agents on fixed prompts, scored
docs/                      README images and development notes
install.sh                 user-level install (symlinks plus doctor)
```

## Credits

Fonts: [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) and
[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), both under the SIL Open Font License 1.1 (license files
in [`assets/fonts/`](skills/explainer-scenes/assets/fonts/)). All artwork is original to this project.

## License

[MIT](LICENSE) © 2026 Gregory Douglas. The bundled fonts keep their own OFL license.
