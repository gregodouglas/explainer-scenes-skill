#!/usr/bin/env bash
# Regression tests for the explainer-scenes skill. Run from anywhere; exits non-zero on the first failure count > 0.
# Needs Node 22+, Chrome/Chromium/Edge, ffmpeg. Set QUICK=1 to skip the GIF and MP4 exports.
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILL="$ROOT/skills/explainer-scenes"
S="$SKILL/scripts/scenes.mjs"
OUT="${TMPDIR:-/tmp}/explainer-scenes-tests"
rm -rf "$OUT" && mkdir -p "$OUT"
fail=0; pass=0
ok()  { pass=$((pass + 1)); echo "ok   $1"; }
bad() { fail=$((fail + 1)); echo "FAIL $1"; [ -n "${2:-}" ] && echo "$2" | sed 's/^/     /'; }

# expect <name> <exit code> <regex the output must match or ""> -- command...
expect() {
  local name="$1" code="$2" re="$3"; shift 4
  local got; got="$("$@" 2>&1)"; local rc=$?
  if [ "$rc" -ne "$code" ]; then bad "$name (exit $rc, wanted $code)" "$got"; return; fi
  if [ -n "$re" ] && ! grep -Eq -- "$re" <<<"$got"; then bad "$name (output did not match /$re/)" "$got"; return; fi
  ok "$name"
}

echo "== toolchain"
node "$S" doctor || { echo "toolchain not ready"; exit 1; }

echo "== examples: check clean, render a still of every picture"
for f in "$SKILL"/assets/examples/*.js "$SKILL/assets/starter.js" "$SKILL"/assets/starters/*.js; do
  b="$(basename "$f" .js)"
  expect "check $b" 0 "" -- node "$S" check "$f"
  n="$(node "$S" check "$f" --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).length))')"
  for i in $(seq 1 "$n"); do
    expect "still $b #$i" 0 "\.png$" -- node "$S" still "$f" --scene "$i" -o "$OUT/$b-$i.png"
  done
done

echo "== exports from a fresh starter"
expect "new" 0 "" -- node "$S" new "$OUT/starter.js"
expect "new refuses to overwrite" 2 "already exists" -- node "$S" new "$OUT/starter.js"
expect "check --json" 0 '"problems": \[\]' -- node "$S" check "$OUT/starter.js" --json
expect "still at t=2" 0 "" -- node "$S" still "$OUT/starter.js" --t 2 -o "$OUT/starter-t2.png"
expect "svg" 0 "" -- node "$S" svg "$OUT/starter.js" -o "$OUT/starter.svg"
expect "html" 0 "" -- node "$S" html "$OUT/starter.js" -o "$OUT/starter.html"
grep -q '<svg' "$OUT/starter.svg" && ok "svg has <svg>" || bad "svg has <svg>"
if [ -z "${QUICK:-}" ]; then
  expect "gif" 0 "MB" -- node "$S" gif "$OUT/starter.js" -o "$OUT/starter.gif" --width 800
  expect "sheet" 0 "" -- node "$S" sheet "$SKILL/assets/examples/delivery-app.js" -o "$OUT/sheet.png"
  expect "mp4 one scene" 0 "frames drawn" -- node "$S" mp4 "$SKILL/assets/examples/delivery-app.js" --scene 1 -o "$OUT/scene1.mp4"
fi

echo "== errors are clear and exit non-zero"
printf '' > "$OUT/empty.js"
printf "Kit.diagram({ title: 'x', size: [1200, 700], loop: 3 }, d => {\n  d.icon('nosuch', 300, 300);\n});\n" > "$OUT/icon.js"
printf "// a comment\nKit.diagram({ title: 'x', size: [1200, 700], loop: 3 }, d => {\n  d.box(300, 300, 200, 100, { title: nope });\n});\n" > "$OUT/undef.js"
printf "Kit.diagram({ title: 'x',\n" > "$OUT/syntax.js"
printf "Kit.diagram({ title: 'x', size: [1200, 700], loop: 3 }, d => {\n  d.box(300, 300, 200, 100, { title: 'A' });\n  d.box(320, 300, 200, 100, { title: 'B' });\n  d.box(1400, 300, 200, 100, { title: 'C' });\n});\n" > "$OUT/overlap.js"
expect "missing file"   2 "not found"                         -- node "$S" check "$OUT/nope.js"
expect "empty file"     1 "no Kit.diagram"                    -- node "$S" check "$OUT/empty.js"
expect "unknown icon"   1 'No icon "nosuch".*icon\.js:2:'     -- node "$S" check "$OUT/icon.js"
expect "undefined name" 1 'nope is not defined.*undef\.js:3:' -- node "$S" check "$OUT/undef.js"
expect "syntax error"   1 "SyntaxError"                       -- node "$S" check "$OUT/syntax.js"
expect "overlap found"  1 "overlap .*A @[0-9]+,300 / B"          -- node "$S" check "$OUT/overlap.js"
expect "off stage found" 1 "off stage"                        -- node "$S" check "$OUT/overlap.js"
expect "bad --scene"    1 "--scene must be 1 to 1"            -- node "$S" still "$OUT/overlap.js" --scene 4
expect "bad command"    2 "usage"                             -- node "$S" frobnicate "$OUT/overlap.js"
expect "browser missing" 1 "CHROME=.* does not exist"         -- env CHROME=/nonexistent node "$S" still "$OUT/starter.js"
expect "ffmpeg missing" 1 "needs ffmpeg"                      -- env FFMPEG=/nonexistent node "$S" gif "$OUT/starter.js"
NOTBROWSER="$(node -p process.execPath)" # a real program that exits at once: a browser that cannot start, on any OS
expect "browser blocked: doctor" 1 "BLOCKED"                    -- env CHROME="$NOTBROWSER" node "$S" doctor
expect "browser blocked: render" 1 "could not start.*escalation" -- env CHROME="$NOTBROWSER" node "$S" still "$OUT/starter.js"

echo "== message flows (lanes)"
printf "Kit.diagram({ title: 'x', size: [1200, 700], loop: 3 }, d => {\n  const a = d.box(300, 250, 260, 100, { title: 'A' }), b = d.box(900, 250, 260, 100, { title: 'B' });\n  d.lanes([a, b]).msg(a, a, { label: 'self' });\n});\n" > "$OUT/lane-self.js"
printf "Kit.diagram({ title: 'x', size: [1200, 700], loop: 3 }, d => {\n  const a = d.box(300, 250, 260, 100, { title: 'A' }), b = d.box(900, 250, 260, 100, { title: 'B' }), c = d.box(600, 600, 100, 60, { title: 'C' });\n  d.lanes([a, b]).msg(a, c, { label: 'x' });\n});\n" > "$OUT/lane-stranger.js"
printf "Kit.diagram({ title: 'x', size: [1200, 900], loop: 3 }, d => {\n  const a = d.box(300, 250, 260, 100, { title: 'A' }), b = d.box(900, 250, 260, 100, { title: 'B' });\n  const L = d.lanes([a, b]); d.sequence([L.msg(a, b, { step: 1, label: 'a label far too long to fit between these two lifelines at all' })]);\n  d.zone(600, 600, 1000, 200, { title: 'a zone whose title runs over the left lifeline' });\n  d.box(300, 440, 200, 80, { title: 'On it' }); L.space(400);\n});\n" > "$OUT/lane-bad.js"
expect "lanes: message to itself"   1 "message to itself.*lane-self\.js:3:"  -- node "$S" check "$OUT/lane-self.js"
expect "lanes: end not a party"     1 "must be parties"                      -- node "$S" check "$OUT/lane-stranger.js"
expect "lanes: label too wide"      1 "too wide for the .*px between lifelines" -- node "$S" check "$OUT/lane-bad.js"
expect "lanes: lifeline in title"   1 'lifeline of "A" crosses the title'    -- node "$S" check "$OUT/lane-bad.js"
expect "lanes: object on lifeline"  1 'sits on the lifeline of "A"'          -- node "$S" check "$OUT/lane-bad.js"

printf "Kit.diagram({ title: 'x', size: [1200, 1200], loop: 3 }, d => { d.box(600, 300, 260, 100, { title: 'A' }); });\n" > "$OUT/tall.js"
expect "empty canvas at bottom" 1 "empty canvas at the bottom: set the height" -- node "$S" check "$OUT/tall.js"
cat > "$OUT/bal.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [1200, 900], loop: 3 }, d => {
  d.zone(600, 500, 1000, 600, { title: 'wide' });
  d.box(280, 420, 260, 120, { title: 'A' }); d.box(280, 640, 260, 120, { title: 'B' });
});
Kit.diagram({ title: 'x', size: [1200, 700], loop: 3 }, d => { d.box(200, 400, 260, 120, { title: 'A' }); d.box(560, 400, 260, 120, { title: 'B' }); });
Kit.diagram({ title: 'x', size: [1200, 700], loop: 3 }, d => { d.zone(600, 450, 1000, 300, { title: 'empty' }); });
EOF2
expect "balance: zone half empty"  1 'zone "wide" is 1000px wide but its contents use 260px: narrow it to about 360' -- node "$S" check "$OUT/bal.js" --scene 1
expect "balance: centred for you, sides too wide" 1 "290px of empty canvas at each side: spread the objects out, or set the width in size to about 780$" -- node "$S" check "$OUT/bal.js" --scene 2
node "$S" check "$OUT/bal.js" --scene 2 | grep -q 'left of centre' && bad "picture off centre is centred" || ok "picture off centre is centred"
expect "balance: empty zone"       1 'zone "empty" has nothing inside it'  -- node "$S" check "$OUT/bal.js" --scene 3
expect "--out works like -o"       0 "bal-out\.png"                        -- node "$S" still "$OUT/bal.js" --scene 2 --out "$OUT/bal-out.png"
mkdir -p "$OUT/themed"
printf '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60"><rect width="120" height="60" fill="#0E7490"/></svg>' > "$OUT/themed/logo.svg"
printf '{ "accent": "#0E7490", "logo": "logo.svg", "footer": "example.com" }' > "$OUT/themed/scenes-theme.json"
cp "$SKILL/assets/starter.js" "$OUT/themed/t.js"
expect "theme beside the file"     0 "theme: .*scenes-theme.json \(beside the scene file\)" -- node "$S" check "$OUT/themed/t.js"
expect "theme applied in still"    0 "t-themed\.png" -- node "$S" still "$OUT/themed/t.js" -o "$OUT/t-themed.png"
expect "preset by name"            0 "theme: preset midnight" -- node "$S" check "$OUT/themed/t.js" --theme midnight
printf '{ "preset": "graphite", "accent": "#FF0000" }' > "$OUT/preset-file.json"
expect "preset in a theme file"    0 "theme: .*preset-file.json \(preset graphite\)" -- node "$S" still "$OUT/themed/t.js" --theme "$OUT/preset-file.json" -o "$OUT/t-graphite.png"
expect "unknown preset"            2 'no colour preset "neon"' -- env SCENES_THEME=neon node "$S" check "$OUT/themed/t.js"
for p in "$SKILL"/assets/themes/*.json; do n="$(basename "$p" .json)"
  expect "preset $n: examples check clean" 0 "" -- node "$S" check "$SKILL/assets/examples/diagrams.js" --theme "$n"
done
printf '{ "colour": "red" }' > "$OUT/bad-theme.json"
expect "theme: unknown key"        2 "unknown key colour"  -- node "$S" check "$OUT/themed/t.js" --theme "$OUT/bad-theme.json"
printf '{ "logo": "missing.svg" }' > "$OUT/nologo.json"
expect "theme: logo missing"       2 "logo missing.svg not found" -- env SCENES_THEME="$OUT/nologo.json" node "$S" check "$OUT/themed/t.js"
cat > "$OUT/notes.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [1200, 760], loop: 3 }, d => {
  const a = d.box(220, 250, 300, 100, { title: 'A' }), b = d.box(600, 250, 300, 100, { title: 'B' }), c = d.box(980, 250, 300, 100, { title: 'C' });
  const L = d.lanes([a, b, c]); L.msg(a, b, { step: 1, label: 'go' }); L.note('Wait a bit', { over: b }); L.note('All agree on keys'); L.msg(b, c, { step: 2, label: 'next' });
});
EOF2
cat > "$OUT/note-stranger.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [1200, 760], loop: 3 }, d => {
  const a = d.box(300, 250, 300, 100, { title: 'A' }), b = d.box(900, 250, 300, 100, { title: 'B' }), z = d.box(600, 600, 100, 60, { title: 'Z' });
  d.lanes([a, b]).note('x', { over: z });
});
EOF2
expect "lanes: note over a party"  0 "ok$"                 -- node "$S" check "$OUT/notes.js"
expect "lanes: note over stranger" 1 "over must be a party" -- node "$S" check "$OUT/note-stranger.js"
cat > "$OUT/pair.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [700, 900], loop: 3 }, d => {
  const c = d.box(350, 300, 300, 100, { title: 'Client' }), s = d.box(350, 720, 300, 100, { title: 'Server' });
  d.link(c, s, { from: 'bottom', to: 'top', shift: -40, step: 1, label: 'GET user', labelAt: .38 });
  d.link(c, s, { from: 'bottom', to: 'top', shift: 40, step: 2, label: 'GET orders', labelAt: .62 });
});
EOF2
expect "parallel links: labels go outside" 0 "ok$" -- node "$S" check "$OUT/pair.js"
cat > "$OUT/merge.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [1000, 900], loop: 3 }, d => {
  const a = d.box(400, 300, 260, 100, { title: 'API' }), q = d.box(900, 500, 260, 100, { title: 'Queue' }), w = d.box(400, 700, 260, 100, { title: 'Worker' });
  d.link(a, q, { bend: true, step: 1, label: 'put' }); d.link(q, w, { bend: true, step: 2, label: 'take' });
});
EOF2
expect "links meeting at one point spread apart" 0 "ok$" -- node "$S" check "$OUT/merge.js"
sed 's/label: .put. }/label: "put", shift: 0 }/; s/label: .take. }/label: "take", shift: 0 }/' "$OUT/merge.js" > "$OUT/merge-pinned.js"
expect "links pinned by hand that merge are reported" 1 "run along the same line" -- node "$S" check "$OUT/merge-pinned.js"
cat > "$OUT/fan.js" <<'EOF2'
Kit.diagram({ title: 'Fan out', size: [1200, 760], loop: 4 }, d => {
  const lb = d.box(600, 280, 300, 110, { icon: 'balancer', title: 'Load balancer' });
  const g = d.grid({ cols: 2, top: 500, rowH: 110, gap: 240, left: 160, right: 1040 });
  const a = d.box(g.cell(0, 0), { icon: 'server', title: 'Web A' }), b = d.box(g.cell(1, 0), { icon: 'server', title: 'Web B' });
  d.sequence([d.link(lb, a, { bend: true, from: 'bottom', to: 'top' }), d.link(lb, b, { bend: true, from: 'bottom', to: 'top' })]);
});
EOF2
expect "fan-out from one side spreads" 0 "ok$" -- node "$S" check "$OUT/fan.js"
sed 's/left: 160, right: 1040/left: 100, right: 560/' "$OUT/fan.js" > "$OUT/fan-left.js"
node "$S" check "$OUT/fan-left.js" | grep -Eq 'same line|runs behind|passes through' && bad "fan-out to one side: legs staggered" "$(node "$S" check "$OUT/fan-left.js")" || ok "fan-out to one side: legs staggered"
cat > "$OUT/tight.js" <<'EOF2'
Kit.diagram({ title: 'x', footer: 'example.com', size: [1200, 600], loop: 3 }, d => {
  d.zone(600, 375, 1080, 320, { title: 'z' });
  d.box(600, 380, 220, 110, { icon: 'server', title: 'API', sub: 'HTTP/2, protobuf, gzip' });
});
EOF2
expect "box text: names line and width" 1 '"HTTP/2, protobuf, gzip" is .*px too wide.*make the box [0-9]+ wide' -- node "$S" check "$OUT/tight.js"
expect "footer too close"            1 "footer is only .*px below the picture" -- node "$S" check "$OUT/tight.js"
expect "check ends with a summary"   1 "problems: fix each one and run check again" -- node "$S" check "$OUT/tight.js"
cat > "$OUT/seam.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [1200, 700], loop: 4 }, d => {
  const a = d.box(300, 400, 260, 110, { title: 'A' }), b = d.box(900, 400, 260, 110, { title: 'B' });
  b.enter(1); d.link(a, b, { step: 1, label: 'go' }).send(3.5, { dur: 1 });
});
EOF2
expect "loop seam: object that enters" 1 "B @900,400 looks different at the end of the loop" -- node "$S" check "$OUT/seam.js"
expect "loop seam: dot past the end"   1 "runs from 3.5s to 4.5s, past the 4s loop.*start it by 2.85s" -- node "$S" check "$OUT/seam.js"
cat > "$OUT/idle.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [1200, 700], loop: 10 }, d => {
  const a = d.box(300, 400, 260, 110, { title: 'A' }), b = d.box(900, 400, 260, 110, { title: 'B' });
  d.icon('database', 600, 580, { label: 'db', size: 80 }).dim(0);
  d.link(a, b, { step: 1, label: 'go' }).send(.3, { dur: 1 });
});
EOF2
expect "idle: frozen GIF reported"     1 "nothing moves for .*s of the 10s loop.*set loop to about" -- node "$S" check "$OUT/idle.js"
if node "$S" check "$OUT/idle.js" | grep -q "jumps when"; then bad "dim(0) is not a loop seam" "$(node "$S" check "$OUT/idle.js")"; else ok "dim(0) is not a loop seam"; fi
cat > "$OUT/note.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [1200, 900], loop: 3 }, d => {
  d.zone(600, 600, 1000, 400, { title: 'cluster', note: 'headless Chrome' });
  const a = d.box(965, 250, 250, 110, { title: 'A' }), b = d.box(965, 650, 250, 110, { title: 'B' }), c = d.box(640, 650, 250, 110, { title: 'C' });
  d.link(a, b, { step: 1, label: 'go' }); d.link(c, b, { step: 2, label: 'a very long label' });
});
EOF2
cat > "$OUT/top.js" <<'EOF2'
Kit.diagram({ title: 'x', size: [1200, 900], loop: 3 }, d => {
  d.zone(600, 640, 1000, 360, { title: 'workers' });
  [200, 1000].forEach(x => d.link(d.box(x, 680, 200, 100, { title: 'W' }), d.box(x, 260, 200, 100, { title: 'Q' })));
});
Kit.diagram({ title: 'x', size: [1200, 900], loop: 3 }, d => {
  d.zone(600, 640, 1000, 360, { title: 'a long title for the worker pool' });
  [200, 400, 600, 800, 1000].forEach(x => d.link(d.box(x, 680, 150, 100, { title: 'W' }), d.box(x, 260, 150, 100, { title: 'Q' })));
});
EOF2
expect "zone title crossed: free titleAt"  1 'crosses the title of zone "workers": set titleAt: [0-9]+ \(clear' -- node "$S" check "$OUT/top.js" --scene 1
expect "zone title crossed: no room"       1 'no titleAt is clear'  -- node "$S" check "$OUT/top.js" --scene 2
expect "zone note crossed by a link"  1 'crosses the note of zone "cluster"' -- node "$S" check "$OUT/note.js"
expect "label hides a short arrow"    1 "hides most of its link"            -- node "$S" check "$OUT/note.js"
printf "Kit.diagram({ title: 'x', size: [700, 500], loop: 3 }, d => { d.text(350, 300, 200, '{user{name,orders}}x', { mono: true }); });\n" > "$OUT/mono.js"
expect "mono text measured in mono"  1 'text "\{user\{name,orders\}\}x" is .*px wider than its 200px width' -- node "$S" check "$OUT/mono.js"
expect "unknown option refused"    2 'unknown option "--output"'           -- node "$S" still "$OUT/bal.js" --output "$OUT/x.png"

echo "== layout helpers and tidy checks"
cat > "$OUT/grid.js" <<'JS'
Kit.diagram({ title: 'Grid', size: [1200, 760], loop: 4 }, d => {
  const g = d.grid({ cols: 3, top: 300, rowH: 130, rowGap: 140 });
  const row = r => ['A', 'B', 'C'].map((t, c) => d.box(g.cell(c, r), { icon: 'server', title: t + r, sub: 'one line' }));
  const a = row(0), b = row(1);
  d.zone({ around: a, title: 'top' }); d.zone({ around: b, title: 'bottom' });
  d.sequence([d.link(a[0], a[1]), d.link(a[1], a[2])]);
});
JS
expect "grid + zone around check clean" 0 "ok$" -- node "$S" check "$OUT/grid.js"
cat > "$OUT/peers.js" <<'JS'
Kit.diagram({ title: 'Peers', size: [1200, 600], loop: 4 }, d => {
  const g = d.grid({ cols: 3, top: 300, rowH: 120 });
  ['Phoenix Project reading', 'Docker', 'Git'].forEach((t, c) => d.box(g.cell(c, 0), { icon: 'file', title: t }).pulse(1));
});
JS
expect "one long title shrinks its row: said" 1 'the 3 boxes in the row at y 360 share one title size, and "Phoenix Project reading" brings it down to' -- node "$S" check "$OUT/peers.js"
expect "peers svg" 0 "" -- node "$S" svg "$OUT/peers.js" -o "$OUT/peers.svg"
n="$(grep -o 'data-r="t"[^>]*font-size="[0-9]*"' "$OUT/peers.svg" | grep -o 'font-size="[0-9]*"' | sort -u | wc -l | tr -d ' ')"
[ "$n" = 1 ] && ok "boxes in a row share one title size" || bad "boxes in a row share one title size" "$n sizes"
cat > "$OUT/tidy.js" <<'JS'
Kit.diagram({ title: 'Tidy', size: [1200, 1000], loop: 4 }, d => {
  d.box(300, 300, 260, 110, { title: 'Top' });
  d.box(307, 600, 260, 110, { title: 'Below' });
  const p = d.box(700, 300, 280, 110, { title: 'Wide' });
  const q = d.box(1000, 300, 260, 110, { title: 'Near' });
  d.link(p, q);
  d.zone(400, 820, 500, 200, { title: 'one' }); d.zone(800, 840, 500, 200, { title: 'two' });
  d.zone(1100, 600, 160, 150, {}); d.box(1100, 600, 140, 80, { title: 'Snug' });
});
JS
expect "column off by a few px: snapped, not reported" 1 '' -- node "$S" check "$OUT/tidy.js"
node "$S" check "$OUT/tidy.js" | grep -q 'off the column' && bad "snapped box still reported" || ok "snapped box not reported"
expect "tidy svg" 0 "" -- node "$S" svg "$OUT/tidy.js" -o "$OUT/tidy.svg"
printf "Kit.diagram({ title: 'Snap', loop: 3 }, d => {\n  d.box(300, 300, 260, 110, { title: 'Top' }).pulse(1);\n  d.box(307, 600, 260, 110, { title: 'Below' });\n});\n" > "$OUT/snap.js"
expect "snap svg" 0 "" -- node "$S" svg "$OUT/snap.js" -o "$OUT/snap.svg"
xs="$(grep -oE 'translate\([0-9.]+ (300|600)\.00\)' "$OUT/snap.svg" | cut -d' ' -f1 | sort -u | wc -l | tr -d ' ')"
expect "snap still" 0 "" -- node "$S" still "$OUT/snap.js" -o "$OUT/snap.png"
h="$(node -e 'console.log(require("fs").readFileSync(process.argv[1]).readUInt32BE(20))' "$OUT/snap.png")"
[ "$h" = 720 ] && ok "default size fits the height (720)" || bad "default size fits the height" "got $h"
[ "$xs" = 1 ] && ok "box 7px off its column lands on it" || bad "box 7px off its column lands on it" "$(grep -oE 'translate\([0-9.]+ (300|600)\.00\)' "$OUT/snap.svg")"
expect "row of nearly one width"  1 'the boxes in the row at y 300 are 260, 280 wide: give them one width'                -- node "$S" check "$OUT/tidy.js"
expect "arrow too short"          1 'shows as an arrowhead and no line: move them about [0-9]+px further apart'           -- node "$S" check "$OUT/tidy.js"
expect "zones overlap"            1 'zone "one" and zone "two" overlap by [0-9]+px'                                       -- node "$S" check "$OUT/tidy.js"
expect "zone contents crowd edge" 1 'zone "untitled": its contents are only 10px from its left edge'                      -- node "$S" check "$OUT/tidy.js"
printf "Kit.diagram({ title: 'x', size: [700, 500], loop: 3 }, d => { d.box(350, 300, 200, 100, { sub: 'no title' }); });\n" > "$OUT/notitle.js"
expect "box without a title"      1 'box needs a title'                                                                   -- node "$S" check "$OUT/notitle.js"

echo "== whole layouts"
for k in flow matrix tiers lanes; do expect "new --kind $k" 0 "" -- node "$S" new "$OUT/kind-$k.js" --kind "$k"; cmp -s "$OUT/kind-$k.js" "$SKILL/assets/starters/$k.js" && ok "--kind $k copies its starter" || bad "--kind $k copies its starter"; done
expect "new --kind unknown"  2 'no starter "nope": flow, lanes, matrix, tiers' -- node "$S" new "$OUT/kind-x.js" --kind nope
expect "new with a stray option" 2 'new takes only --kind' -- node "$S" new "$OUT/kind-y.js" --bogus
cat > "$OUT/layouts.js" <<'JS'
Kit.diagram({ title: 'Snake', loop: 8 }, d => { d.flow(['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'], { labels: ['a', 'bb', 'ccc', 'dd', 'e', 'ff'] }); });
Kit.diagram({ title: 'Grid with gaps', loop: 4 }, d => { d.matrix({ cols: ['A', 'B', 'C', 'D'], cells: [['1', null, '3', '4'], [null, '6', '7', null]] }); });
Kit.diagram({ title: 'Layers', loop: 6 }, d => { const t = d.tiers([['Top', ['Web', 'API', 'Admin', 'Jobs']], ['Bottom', ['Database']]], { links: [['Web', 'Database', 'SQL'], ['Jobs', 'Database', 'SQL']] }); d.label(600, 1000, t.get('API').peer.title); });
JS
expect "flow, matrix and tiers check clean" 0 "" -- node "$S" check "$OUT/layouts.js"
printf "Kit.diagram({ title: 'x', loop: 3 }, d => { d.flow(['A', 'B']).get('C'); });\n" > "$OUT/get.js"
expect "get names the titles it has" 1 'no box titled "C": "A", "B"' -- node "$S" check "$OUT/get.js"
printf "Kit.diagram({ title: 'x', loop: 3 }, d => { d.matrix({ cols: ['A'] }); });\n" > "$OUT/nocells.js"
expect "matrix without cells" 1 'matrix needs cells' -- node "$S" check "$OUT/nocells.js"

echo "== README samples check clean"
for f in "$ROOT"/docs/samples/*.js; do expect "sample $(basename "$f")" 0 "ok$" -- node "$S" check "$f"; done

echo "== cold-test tooling"
bash -n "$ROOT/tests/cold/run.sh" && ok "cold run.sh parses" || bad "cold run.sh parses"
node --check "$ROOT/tests/cold/score.mjs" && ok "cold score.mjs parses" || bad "cold score.mjs parses"
for p in "$ROOT"/tests/cold/prompts/*/; do for f in "$p"files/*.js; do [ -e "$f" ] && expect "fixture $(basename "$f") checks clean" 0 "" -- node "$S" check "$f"; done; [ -f "$p/expect.json" ] && { node -e "JSON.parse(require('fs').readFileSync(process.argv[1]))" "$p/expect.json" && ok "$(basename "$p") expect.json parses" || bad "$(basename "$p") expect.json"; }; done

echo "== version"
expect "versions agree" 0 "^version [0-9]" -- bash "$ROOT/tests/version.sh"
expect "--version prints it" 0 "^[0-9]+\.[0-9]+\.[0-9]+$" -- node "$S" --version
if [ -z "${CI:-}" ] && git -C "$ROOT" rev-parse >/dev/null 2>&1 && [ "$(git -C "$ROOT" config core.hooksPath)" != .githooks ]; then
  git -C "$ROOT" config core.hooksPath .githooks && echo "note: enabled the repo's git hooks (core.hooksPath=.githooks)"
fi

echo "== skill folder"
fm="$(awk 'NR==1&&/^---$/{f=1;next} f&&/^---$/{exit} f' "$SKILL/SKILL.md")"
grep -q '^name: explainer-scenes$' <<<"$fm" && ok "frontmatter name matches folder" || bad "frontmatter name matches folder"
desc="$(grep '^description:' <<<"$fm" | cut -d' ' -f2-)"
[ -n "$desc" ] && [ "${#desc}" -le 1024 ] && ok "description present, ${#desc} <= 1024 chars" || bad "description length ${#desc}"
lines="$(wc -l < "$SKILL/SKILL.md" | tr -d ' ')"
[ "$lines" -le 500 ] && ok "SKILL.md is $lines lines (<= 500)" || bad "SKILL.md is $lines lines"
for ref in $(grep -oE '(references|assets|scripts)/[A-Za-z0-9_./-]+\.(md|js|mjs|html)' "$SKILL/SKILL.md" | sort -u); do
  [ -e "$SKILL/$ref" ] && ok "SKILL.md link $ref exists" || bad "SKILL.md link $ref is broken"
done
# The skill must stay harness-neutral: no tool names from one agent product in the files agents read.
if grep -rnEi 'claude code|\bRead tool\b|\bBash tool\b|ToolSearch|TodoWrite|codex cli|opencode|cursor' "$SKILL" --include='*.md'; then
  bad "harness-specific names in skill docs (above)"
else ok "skill docs are harness-neutral"; fi

echo "== private-name guard"
if [ -f "$ROOT/tests/guard.local" ] && command -v git >/dev/null && git -C "$ROOT" rev-parse >/dev/null 2>&1; then
  hits="$(git -C "$ROOT" ls-files -co --exclude-standard -z | (cd "$ROOT" && xargs -0 grep -niIE -f tests/guard.local -- 2>/dev/null) | grep -v '^tests/guard.local:')"
  [ -z "$hits" ] && ok "no private names in tracked files" || bad "private names found" "$hits"
else echo "skip (no tests/guard.local)"; fi

echo
echo "$pass passed, $fail failed. Renders in $OUT"
[ "$fail" -eq 0 ]
