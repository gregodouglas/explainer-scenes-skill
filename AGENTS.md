# Working in this repo

This repo IS the skill. The canonical content is `skills/explainer-scenes/`; everything else supports it. If a local
`docs/HANDOFF.md` exists (gitignored working notes: decisions, what has been tested, what is next), read it first;
`CHANGELOG.md` records what changed.

- Run `tests/run.sh` before committing (`QUICK=1` skips the GIF and MP4 exports). Every example must `check` clean.
- After changing `SKILL.md`, `references/`, the kit or the CLI, run the cold tests (`tests/cold/README.md`) and compare
  `summary.md` with the previous batch. They cost tokens: ask before running a large batch.
- After changing `assets/` or `scripts/`, also look at a still of each example: `check` compares boxes and cannot see
  balance or a confusing route.
- Keep the skill harness-neutral: no tool names from one agent product in `SKILL.md` or `references/` (the test greps
  for some). Plain Markdown and one Node script with no npm dependencies; Node 22+ built-ins only.
- `SKILL.md` stays short; detail goes in `references/`, loaded on demand. Every file it names must exist (tested).
- Arrows in examples are claims: draw who contacts whom, and verify technical facts before committing an example.
- Nothing private goes in a committed file: no employer, client or internal system names, hostnames or home paths.
  `tests/guard.local` (gitignored, one regex per line) lists them; `tests/run.sh` fails if a tracked file matches.
- macOS BSD tools: no GNU `sed -i` without `''`, no `\n` in sed replacements.
- Commits you help write carry a `Co-Authored-By:` trailer naming the tool. Add a `CHANGELOG.md` entry under
  Unreleased for user-visible changes; the pre-commit hook refuses a change under `skills/` without one
  (`NO_CHANGELOG=1` for changes users won't notice).
- Versions: `.claude-plugin/plugin.json`, its entry in `marketplace.json`, the `metadata.version` in `SKILL.md` and the
  newest CHANGELOG release must agree (`tests/version.sh`, run by `tests/run.sh` and CI). Never edit them by hand or tag by hand: `./release.sh
  <X.Y.Z|major|minor|patch>` bumps them all, dates the changelog, runs the tests, commits, tags `vX.Y.Z` and pushes;
  the tag's workflow publishes the GitHub release from that changelog section. Patch for fixes, minor for new
  features or checks, major for a change that breaks existing diagram files.
- `tests/run.sh` turns on the repo's git hooks (`core.hooksPath=.githooks`) the first time it runs in a clone.
