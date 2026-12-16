// Every asset in the kit on three pages. Look here before drawing something new.
const grid = (n, cols, x0, y0, dx, dy) => [x0 + (n % cols) * dx, y0 + Math.floor(n / cols) * dy];

Kit.scene({ title: 'Icons', duration: 3 }, s => {
  Object.entries(Kit.icons).forEach(([name, ic], i) => {
    const [x, y] = grid(i, 7, 190, 290, 256, 208);
    s.icon(name, x, y, { label: name, size: ic.w * Math.min(1, 108 / ic.h, 175 / ic.w) }).enter(i * .04, 'pop');
  });
});

Kit.scene({ title: 'People, status and *roads*', duration: 5 }, s => {
  const ps = Object.keys(Kit.looks).map((l, i) => s.person(215 + i * 213, 320, l, { name: l, role: ['developer', 'operator', 'customer', 'architect', 'analyst', 'support', 'manager', 'tester'][i] }).enter(i * .07));
  ['ok', 'warn', 'bad', 'info', 'plain'].forEach((t, i) => s.pill(310 + i * 325, 520, t, t, 26).enter(.6 + i * .08, 'pop'));
  const kinds = [['road', 'closed gate'], ['road', 'open gate'], ['line', 'line'], ['arrow', 'arrow']];
  kinds.forEach(([kind, label], i) => {
    const x = 300 + (i % 2) * 840, y = 690 + Math.floor(i / 2) * 210;
    const a = s.tile(x, y, { icon: 'phone', size: 100 }), b = s.tile(x + 480, y, { icon: 'server', size: 100 });
    const l = s.link(a, b, { kind }).draw(1);
    if (i < 2) { const g = l.gate(.55).enter(1.5); if (i) g.open(2); }
    if (i !== 0) l.send(2.4, { dur: 2, label: i === 3 ? 'v2' : undefined }); else l.send(2.4, { to: .38, stay: true, color: Kit.theme.bad });
    s.label(x + 240, y + 68, label, { mono: true, size: 23 });
  });
});

Kit.scene({ title: 'Windows, code and *zones*', duration: 6 }, s => {
  s.browser(400, 400, 600, 370, { url: 'code.example.com/parcels', head: 'parcels', files: [['dir', 'src', 'Add route map'], ['dir', 'config', 'Raise time limit'], ['file', 'README.md', 'First commit']] }).enter(0);
  s.terminal(400, 820, 600, 330, ['$ deploy --env test', 'building image...', '+ 3 copies healthy', '! 1 warning: old cert', '# took 41s'], { title: 'terminal' }).enter(.2).play(.8);
  s.code(1010, 330, 500, { file: 'app.yaml', diff: true, lines: [' name: parcels', '-replicas: 1', '+replicas: 3', ' port: 8080'] }).enter(.4);
  s.code(1010, 600, 500, { file: 'routes.ts', lines: ['export function next(id) {', '  return routes.get(id); // fast', '}'] }).enter(.6);
  s.review(1010, 877, 500, { title: 'Run 3 copies', n: 7, file: 'app.yaml', add: 1, del: 1, look: 'dev', by: 'Ravi', status: 'Approved' }).enter(.8);
  s.zone(1560, 380, 480, 330, { solid: true, title: 'Production', note: 'eu-west' }).enter(1); s.icon('rack', 1560, 400, { size: 190 }).enter(1.3, 'pop');
  s.zone(1560, 790, 480, 380, { title: 'cluster', note: 'dashed', dashed: true, color: Kit.theme.chapters[3] }).enter(1.2);
  s.tile(1450, 790, { icon: 'box', label: 'pod-a' }).enter(1.5, 'pop'); s.tile(1670, 790, { icon: 'box', label: 'pod-b' }).enter(1.6, 'pop');
});
