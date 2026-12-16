#!/usr/bin/env bash
# Link the skill into the folders Claude Code, Codex CLI, opencode, Devin CLI and other Agent Skills readers use,
# then check the toolchain. Idempotent. Run from anywhere.
set -euo pipefail
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/skills/explainer-scenes"
NAME="explainer-scenes"

link() {
  local dir="$1"; mkdir -p "$dir"
  if [ -e "$dir/$NAME" ] && [ ! -L "$dir/$NAME" ]; then
    echo "skip: $dir/$NAME exists and is not a symlink" >&2; return
  fi
  ln -sfn "$SRC" "$dir/$NAME"; echo "linked $dir/$NAME -> $SRC"
}
link "$HOME/.claude/skills"   # Claude Code, opencode
link "$HOME/.agents/skills"   # Codex CLI, Devin CLI, Deep Agents CLI, opencode

echo
command -v node >/dev/null || { echo "node missing: install Node 22 or newer"; exit 1; }
node "$SRC/scripts/scenes.mjs" doctor || true
if command -v codex >/dev/null; then
  echo
  echo "Codex CLI: its sandbox blocks Chrome. To let scenes.mjs run outside it without a prompt, add this to ~/.codex/rules/explainer-scenes.rules:"
  echo "  prefix_rule(pattern = [\"node\", \"$HOME/.agents/skills/$NAME/scripts/scenes.mjs\"], decision = \"allow\")"
fi
