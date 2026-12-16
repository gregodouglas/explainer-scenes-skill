# Cold-test evals

A cold test gives a fresh agent one plain request in an empty folder, with nothing but the installed skill, and
scores what it did. It measures the skill (docs, kit, CLI, messages) the way a real user meets it. Run it after any
change to `SKILL.md`, `references/`, the kit or the CLI, and compare with the last batch.

```sh
./install.sh                          # the agent must see the skill
tests/cold/run.sh codex               # every prompt, Codex CLI
tests/cold/run.sh claude webhook      # one prompt, Claude Code headless
COLD_JOBS=3 tests/cold/run.sh codex   # three at once
```

Each run costs model tokens and a few minutes. Codex on macOS needs `config-snippets/codex.rules` installed, or
every render is blocked by its sandbox (the score shows that as no GIF).

## Prompts

`prompts/<id>/prompt.txt` is the whole request. `files/` (optional) is copied into the empty folder first, for
refine tests. `expect.json` (optional): `must` and `mustNot` are regexes over the diagram source (`(?i)` prefix for
case-insensitive), and `keepPositions: true` counts objects from `files/` that moved.

| id | Tests |
|---|---|
| `cdn` | an architecture flow from scratch: both a cache hit and a miss |
| `webhook` | a message flow: should use `d.lanes`, not hand-drawn lifelines |
| `refine` | the Refine path: retarget one arrow, move nothing else, re-export |

Keep prompts on topics that aren't in `assets/examples/`, so a run can't copy its answer.

## Score

From the transcript and the files, never from what the agent says:

- **pass**: used the skill, rendered with the real CLI (no substitute renderer), ran `check`, final `check` clean
  when re-run by the scorer, a GIF under 2 MB, `expect.json` met, and nothing moved that should have stayed.
- **check rounds**, **time**, **cost** (Claude only).
- **looked**: opened a rendered image. Claude Code logs this; Codex `exec --json` does not, so it shows `?`.
- **said so**: the final message says it looked, or says it couldn't.

Output: one folder per run under `$COLD_OUT` (default `$TMPDIR/explainer-scenes-cold/<time>`) with the transcript,
the agent's files and `score.json`, plus `summary.md` for the batch.
