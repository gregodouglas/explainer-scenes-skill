#!/usr/bin/env bash
# The version lives in four places that must agree: .claude-plugin/plugin.json, its entry in marketplace.json, the
# SKILL.md metadata, and the newest released heading in CHANGELOG.md. Pass a tag (v1.2.3) to also check it matches. Prints "version X.Y.Z".
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
plugin="$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).version))' < "$ROOT/.claude-plugin/plugin.json" | tr -d '\r')" # stdin: node on Windows can't open a Git Bash path
market="$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).plugins.find(p=>p.name==="explainer-scenes").version))' < "$ROOT/.claude-plugin/marketplace.json" | tr -d '\r')"
skill="$(awk 'NR==1&&/^---/{f=1;next} f&&/^---/{exit} f&&/^[[:space:]]+version:/{gsub(/[" \r]/,"",$2);print $2}' "$ROOT/skills/explainer-scenes/SKILL.md")"
log="$(grep -m1 -oE '^## \[[0-9]+\.[0-9]+\.[0-9]+\]' "$ROOT/CHANGELOG.md" | tr -d '#[] ')"
bad=0
[ "$plugin" = "$skill" ] || { echo "plugin.json says $plugin but SKILL.md metadata.version says $skill" >&2; bad=1; }
[ "$plugin" = "$market" ] || { echo "plugin.json says $plugin but marketplace.json says $market" >&2; bad=1; }
[ "$plugin" = "$log" ]   || { echo "plugin.json says $plugin but the newest CHANGELOG release is $log" >&2; bad=1; }
grep -q '^## \[Unreleased\]' "$ROOT/CHANGELOG.md" || { echo "CHANGELOG.md has no ## [Unreleased] section" >&2; bad=1; }
if [ -n "${1:-}" ] && [ "${1#v}" != "$plugin" ]; then echo "tag $1 does not match version $plugin" >&2; bad=1; fi
[ "$bad" = 0 ] || { echo "Versions change only through ./release.sh, which updates them all together." >&2; exit 1; }
echo "version $plugin"
