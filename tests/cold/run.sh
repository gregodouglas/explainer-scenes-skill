#!/usr/bin/env bash
# Cold-test evals: give a fresh agent one fixed request in an empty folder, then score what it did.
#
#   tests/cold/run.sh <codex|claude> [prompt-id ...]     default: every folder in tests/cold/prompts/
#
# Each run gets its own folder under $COLD_OUT (default: $TMPDIR/explainer-scenes-cold/<timestamp>), with the
# agent's transcript, its files, and score.json. A summary table is printed at the end and saved as summary.md.
# The agent must already see the skill (run install.sh). Runs are sequential and cost model tokens: each takes
# a few minutes.
#   COLD_MODEL=...   model to pass to the harness (default: the harness's own default)
#   COLD_JOBS=N      run N prompts at once (default 1)
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
harness="${1:-}"; shift || true
case "$harness" in codex|claude) ;; *) echo "usage: tests/cold/run.sh <codex|claude> [prompt-id ...]" >&2; exit 2 ;; esac
command -v "$harness" >/dev/null || { echo "$harness is not installed" >&2; exit 2; }
ids=("$@"); [ ${#ids[@]} -eq 0 ] && ids=($(ls "$HERE/prompts"))
OUT="${COLD_OUT:-${TMPDIR:-/tmp}/explainer-scenes-cold/$(date +%Y%m%d-%H%M%S)}"
mkdir -p "$OUT"

one() {
  local id="$1" dir="$OUT/$harness-$1" prompt
  [ -f "$HERE/prompts/$id/prompt.txt" ] || { echo "no prompt $id" >&2; return; }
  mkdir -p "$dir/work"; prompt="$(cat "$HERE/prompts/$id/prompt.txt")"
  [ -d "$HERE/prompts/$id/files" ] && cp -R "$HERE/prompts/$id/files/." "$dir/work/"
  echo "start $harness $id -> $dir"
  local t0 rc; t0=$(date +%s)
  if [ "$harness" = codex ]; then
    codex exec -s workspace-write -C "$dir/work" --skip-git-repo-check --json ${COLD_MODEL:+-m "$COLD_MODEL"} \
      -o "$dir/final.txt" "$prompt" < /dev/null > "$dir/transcript.jsonl" 2> "$dir/stderr.txt"; rc=$?
  else
    (cd "$dir/work" && claude -p "$prompt" --output-format stream-json --verbose ${COLD_MODEL:+--model "$COLD_MODEL"} \
      --allowedTools "Bash Read Write Edit Glob Grep WebFetch WebSearch Skill" \
      < /dev/null > "$dir/transcript.jsonl" 2> "$dir/stderr.txt"); rc=$?
  fi
  echo "{\"harness\":\"$harness\",\"prompt\":\"$id\",\"seconds\":$(( $(date +%s) - t0 )),\"exit\":$rc}" > "$dir/meta.json"
  node "$HERE/score.mjs" "$dir" "$HERE/prompts/$id" > "$dir/score.json" 2> "$dir/score.err" || true
  echo "done  $harness $id"
}

jobs="${COLD_JOBS:-1}"
for id in "${ids[@]}"; do
  one "$id" &
  while [ "$(jobs -rp | wc -l | tr -d ' ')" -ge "$jobs" ]; do sleep 2; done
done
wait
node "$HERE/score.mjs" --summary "$OUT" | tee "$OUT/summary.md"
