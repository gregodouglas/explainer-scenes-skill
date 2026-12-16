#!/usr/bin/env bash
# Cut a release: the only way the version changes.
#
#   ./release.sh <X.Y.Z | major | minor | patch> [--no-push]
#
# Checks main is clean and up to date, that CHANGELOG.md has entries under ## [Unreleased], then sets the version in
# .claude-plugin/plugin.json, marketplace.json and SKILL.md, turns Unreleased into ## [X.Y.Z] - today, runs
# tests/run.sh, commits "Release X.Y.Z", tags vX.Y.Z and pushes both at once. The tag starts .github/workflows/release.yml, which checks the
# versions again, runs the tests and publishes the GitHub release with that CHANGELOG section as its notes.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; cd "$ROOT"
die() { echo "release: $*" >&2; exit 1; }
want="${1:-}"; push=1; [ "${2:-}" = --no-push ] && push=0
[ -n "$want" ] || die "usage: ./release.sh <X.Y.Z | major | minor | patch> [--no-push]"

cur="$(bash tests/version.sh | sed 's/^version //')" || die "versions disagree before the release; fix that first"
IFS=. read -r ma mi pa <<<"$cur"
case "$want" in
  major) new="$((ma + 1)).0.0" ;; minor) new="$ma.$((mi + 1)).0" ;; patch) new="$ma.$mi.$((pa + 1))" ;;
  *) [[ "$want" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must be X.Y.Z, major, minor or patch"; new="$want" ;;
esac
[ "$(printf '%s\n%s\n' "$cur" "$new" | sort -V | tail -1)" = "$new" ] && [ "$new" != "$cur" ] || die "$new is not newer than $cur"

[ "$(git branch --show-current)" = main ] || die "release from main"
[ -z "$(git status --porcelain)" ] || die "the working tree has changes; commit or stash them"
git fetch -q origin main
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || die "main differs from origin/main; pull or push first"
git rev-parse -q --verify "refs/tags/v$new" >/dev/null && die "tag v$new already exists"

notes="$(awk '/^## \[Unreleased\]/{f=1;next} f&&/^## \[/{exit} f' CHANGELOG.md)"
grep -q '^- ' <<<"$notes" || die "CHANGELOG.md has nothing under ## [Unreleased]"

echo "release $cur -> $new"
node -e '
  const fs = require("fs"), [v] = process.argv.slice(1), p = ".claude-plugin/plugin.json";
  const j = JSON.parse(fs.readFileSync(p, "utf8")); j.version = v; fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n");
  const mp = ".claude-plugin/marketplace.json", m = JSON.parse(fs.readFileSync(mp, "utf8"));
  m.plugins.find(x => x.name === "explainer-scenes").version = v; fs.writeFileSync(mp, JSON.stringify(m, null, 2) + "\n");
  const s = "skills/explainer-scenes/SKILL.md"; fs.writeFileSync(s, fs.readFileSync(s, "utf8").replace(/^(\s+version:\s*)"?[\w.-]+"?/m, `$1"${v}"`));
  const c = "CHANGELOG.md", day = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(c, fs.readFileSync(c, "utf8").replace(/^## \[Unreleased\]\n/m, `## [Unreleased]\n\n## [${v}] - ${day}\n`));
' "$new"
bash tests/version.sh "v$new" >/dev/null || die "versions disagree after the bump (see above)"

if [ -z "${SKIP_TESTS:-}" ]; then
  bash tests/run.sh > "${TMPDIR:-/tmp}/release-tests.log" 2>&1 || { git checkout -- .; die "tests failed; nothing changed. Log: ${TMPDIR:-/tmp}/release-tests.log"; }
fi

git add .claude-plugin/plugin.json .claude-plugin/marketplace.json skills/explainer-scenes/SKILL.md CHANGELOG.md
RELEASING=1 git commit -q -m "Release $new"
git tag -a "v$new" -m "explainer-scenes $new" -m "$notes"
echo "committed and tagged v$new"
if [ "$push" = 1 ]; then
  git push -q --atomic origin main "v$new" && echo "pushed main and v$new; the release workflow publishes the GitHub release"
else
  echo "not pushed. When ready: git push --atomic origin main v$new"
fi
