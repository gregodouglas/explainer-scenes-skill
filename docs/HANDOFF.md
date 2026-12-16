# Handoff: explainer-scenes

Development notes for whoever picks this up next, human or agent. `skills/explainer-scenes/SKILL.md` says how to use
the skill; this file covers why it is the way it is, what has been tested, and what is left. Last updated 2026-12-16.

## Goal

An agent, in any harness, creates and refines animated technical diagrams in the style of the looping explainers in
popular engineering newsletters. Not video first. The look: white stage, clean app windows, shaded icons, people,
numbered steps, flowing arrows.

## Decisions

| Decision | Reason |
|---|---|
| Looping diagrams first, narrated scenes second | `Kit.scene` and MP4 work but are secondary. |
| Plain JS and SVG, not Remotion | No npm install, and the same source gives GIF, PNG, SVG, HTML and MP4. |
| Every frame is a function of time `t` | Stills, GIF and player always match, and loops are exact. |
| One `.js` file per diagram is the source | Refining is a small edit and a re-export. |
| Harness-neutral | Markdown plus one CLI, with `check --json`, `doctor` and non-zero exit codes. No tool names from one harness in the skill docs (tested). |
| Original artwork and own palette | Match the clarity of the inspirations, not their characters, layouts, names or logos. Product logos come in as supplied SVG. |
| First GIF frame is the complete picture | Some mail apps show only that frame. |
| Hard, faint shadows in diagrams | Soft blurs band and enlarge GIFs. |
| Neutral defaults in the repo | A personal or company look belongs in the user's own theme, not the shipped defaults. |
| Cold tests via subagents first | A Sonnet subagent from a subscription Claude Code session, given only a user-style prompt and an empty folder, costs nothing extra and found most fixes. Paid headless runs (`tests/cold/run.sh`) are for baselines. |
| Fix the kit, not the diagram | When an agent or a still shows a problem, the change goes into `kit.js` or a `check` message so every later diagram gets it. |

## Tested

- macOS (Node 24, Chrome, ffmpeg 9.1): every command, all examples, `tests/run.sh` 47/47.
- Linux (Node 22, Chrome, ffmpeg): original development; CI runs `tests/run.sh` on Ubuntu 24.04.
- Cold test, 2026-12-15: a fresh mid-tier agent given only the skill and "diagram how Harvester, RKE2 and Rancher fit
  together". It finished with `check` clean, but the picture had a link doubling back through its target, a link
  crossing two zone titles, and an empty half. Fixed from that run: same-side bend routing, `bendAt`, four new checks,
  fix hints in check messages, `$S` defined, bend geometry and `sequence` timing documented, icon meanings, a layers
  example, `sheet` recommended for checking motion.
- Codex CLI cold test, 2026-12-15 ("Make an animated diagram of how DNS resolution works, for our engineering
  newsletter"). Codex found the skill on its own in `~/.agents/skills`, verified facts, and wrote a strong, correct
  diagram that `check` passes. But Chrome cannot start in Codex's macOS `workspace-write` sandbox (SIGABRT, even
  with `--no-sandbox`; denied mach-lookups for windowserver, launchservicesd and others). `doctor` wrongly said
  ready, the error was empty, the approval request was auto-rejected in `codex exec`, and Codex built its own
  renderer from a canvas library, with wrong font weights. Fixed: `doctor` launches the browser, the launch error
  says what to do, SKILL.md says not to improvise a renderer, and `config-snippets/codex.rules` (checked with
  `codex execpolicy check`) lets Codex run `scenes.mjs` outside the sandbox.

- Codex CLI reruns, 2026-12-15 ("…how a TLS 1.3 handshake works…"). Without the rule: `doctor` reported BLOCKED,
  Codex quoted "Don't write a substitute renderer", made the HTML (which works in the sandbox) and left an export
  script for the user. With `codex.rules` in `~/.codex/rules/`: every command ran through the real CLI, `doctor`
  ok inside Codex (it unwraps `zsh -lc` when matching rules, though `codex execpolicy check` does not), one
  `check` round fixed with the message's hint, GIFs 0.35 MB, done in 3 minutes. Both diagrams were correct against
  RFC 8446. Gaps: Codex never opened its still (SKILL.md step 4 now says rendering is not looking, and the final
  message must say whether it looked), and both runs hand-built lifelines because the kit has no sequence pattern.

- Codex CLI, after `d.lanes` (2026-12-16, same TLS request, rule installed): used `lanes` with `msg`, `note`,
  two `group`s, `space` and `end`, no hand-drawn lifelines; `check` clean on the first run; correct against
  RFC 8446; GIF 0.77 MB at 800px. It said it inspected the still, but `codex exec --json` logged no image-view
  call, so that is unconfirmed.

- Cold-test suite, 2026-12-16 (`tests/cold/`). Scorer validated on the four earlier Codex runs (improvised
  renderer, no GIF, hand-drawn lifelines, and the lanes pass all scored as expected). First batch: Claude Code
  `refine` PASS (one-line edit, nothing moved, looked at the still and said so, 43 s, $0.44). The Codex batch could
  not run: its workspace is out of credits.

- Sonnet subagents from a Claude Code session on a subscription (2026-12-16), as a no-cost stand-in for the
  headless runs: each got only a user-style prompt and an empty folder, then reported its commands and snags.
  All four used the real CLI, ran `check`, looked at the still, and took 40-70 s. CDN (lanes, two groups) and
  webhook retries (lanes): both hit `lanes.note` sitting on the middle lifeline, and neither could tell where
  `$S` pointed. Refine: one-line edit, but the new arrow merged with step 4's and only the still showed it (the
  paid Claude run hit the same merge). REST vs GraphQL vs gRPC panels: labels on parallel vertical arrows had no
  room beside the lines. Each became a fix: `note({ over })`, the `$S` wording, the merged-links check,
  `labelSide` with automatic outside labels for shifted pairs.
  Round 2, same four prompts after those fixes: refine caught the merged arrows at its first `check`; webhook
  used `note({ over })` unprompted with `check` clean first time; nobody tripped on `$S`. Remaining snags, fixed:
  two agents read a piped `check` as passing (now a closing problem count), box text a few px too wide took three
  rounds (now names the line and the width that fits), a zone placed by its corner (doc now says centre), and
  footers crowding the picture (now checked).
  Motion review of those eight diagrams: the five-frame sheet was too small to see dots, so `sheet` now shows six
  labelled moments at twice the size. A diagram that used `dim(0)` flashed once per loop (fixed in the kit), and
  `check` now measures loop seams and frozen stretches. Even spacing in the sheet can miss every dot of a step:
  trust `check` for timing, the sheet for what each moment looks like.

- Pattern 5 (three columns), 2026-12-16: one Sonnet subagent, REST vs GraphQL vs gRPC prompt, empty folder. It copied
  the pattern's `panel` function, key and motion helper, `check` clean after one loop-length fix, looked at the still
  and the sheet, 43 s, GIF 0.37 MB. Fixed from it: mono `d.text` wrapped by sans widths (a brace touched the panel
  edge, which only the still showed), and the key was ambiguous (it listed a second call against the reply arrow),
  so the pattern's key is now `{ ask, reply }`.

## Not tested

- Windows at all.
- GIFs in real mail apps.
- opencode.

## Known limits

- `check` compares boxes and measures empty space. It can't judge whether a route is confusing or a corner crowded.
- Links don't follow a node that moves. In a diagram, anything that enters, exits or moves jumps when the loop restarts (`check` reports it).
- MP4 export needs every picture in the file to be the same size; otherwise use `--scene N`.
- Fonts are Latin only.
- Mapping of errors to `file:line` relies on Chrome's stack format.

## Next

1. **Colour presets.** The owner wants a few built-in light and dark colour schemes rather than a personal brand
   theme. Build them on the theme file (`scenes-theme.json`, `--theme`, `SCENES_THEME`), e.g. a `preset` key or
   named themes in `assets/themes/`. Dark needs `bg`, `card`, `ink`, `muted`, `line`, `soft` and the zone tints to
   work together; check icons and shadows on dark. Show them in the README.
2. **Public release.** The repo is private; making it public is the owner's decision.
3. **Paid baselines.** `tests/cold/run.sh claude` and `codex` (Codex workspace was out of credits) when worth the
   cost. Add an opencode harness to `run.sh`.
4. **Grow the library from real use.** Add an icon or layout when a diagram needs it, not ahead of time.

After changing `assets/` or `scripts/`, run `tests/run.sh` and look at a still from each example.
