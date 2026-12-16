// Three scenes about one invented product: a parcel tracker. Copy a scene and change the nouns.

Kit.scene({ title: 'Who can reach *what*', chapter: [1, 6, 'Networking'], duration: 10 }, s => {
  const driver = s.person(270, 360, 'ben', { name: 'Marco', role: 'driver' }).enter(.3);
  const support = s.person(270, 740, 'farah', { name: 'Leila', role: 'support' }).enter(.5);
  const app = s.browser(920, 450, 660, 370, {
    url: 'parcels.example.com', sidebar: { title: 'Parcels', items: ['Today', 'Routes', 'Returns'] },
    table: { cols: ['Parcel', 'Status'], widths: [1, 1.15], rows: [['PX-201', { pill: 'Delivered', tone: 'ok' }], ['PX-202', { pill: 'On the road', tone: 'info' }], ['PX-203', { pill: 'Delayed', tone: 'warn' }]] },
  }).enter(.1, 'pop');
  const login = s.icon('server', 1600, 350, { label: 'login service' }).enter(.7);
  const db = s.icon('database', 1600, 660, { label: 'parcel database' }).enter(.9);
  const stranger = s.icon('laptop', 920, 925, { label: 'unknown device', size: 150 }).enter(5.6);

  [[driver, app], [support, app], [app, login], [app, db]].forEach(([a, b], i) => {
    const road = s.link(a, b).draw(1.6 + i * .25);
    road.gate(.48).enter(2.9 + i * .12).open(3.6 + i * .12);
    road.send(4.1 + i * .25, { color: i < 2 ? Kit.theme.chapters[1] : Kit.theme.chapters[0] });
    road.send(8 + i * .15, { back: true, color: Kit.theme.chapters[0] });
  });
  const blocked = s.link(stranger, app).draw(6.1, .5);
  const gate = blocked.gate(.5).enter(6.3);
  blocked.send(6.8, { to: .3, dur: .6, color: Kit.theme.bad, stay: true });
  gate.shake(7.4);
  s.cue(0, 'Every connection to the app is a road.').cue(2.9, 'Every road has a gate.').cue(5.6, 'If we do not know you, the gate stays shut.');
});

Kit.scene({ title: 'One change, *four stops*', chapter: [2, 6, 'Delivery pipeline'], duration: 10 }, s => {
  const dev = s.person(230, 400, 'eun', { name: 'Jin', role: 'developer' }).enter(.2);
  const stops = [['file', 'commit', 'Jin saves a change'], ['gear', 'build', 'turn code into an app'], ['shield', 'test', 'try to break it'], ['container', 'package', 'seal it in an image']]
    .map(([icon, label], i) => s.tile(530 + i * 280, 400, { icon, label, size: 150 }).enter(.5 + i * .15, 'pop'));
  const cluster = s.zone(1230, 810, 900, 270, { title: 'production', note: 'real customers' }).enter(6.2);
  const pods = [0, 1, 2].map(i => s.icon('box', 950 + i * 280, 818, { label: `parcels-${i + 1}`, size: 104 }).enter(7.3 + i * .25, 'pop'));
  const links = [dev, ...stops].slice(0, -1).map((n, i) => s.link(n, stops[i], { kind: 'arrow' }).draw(1.3 + i * .15, .4));
  links.forEach((l, i) => { l.send(2.3 + i * .95, { dur: .7 }); stops[i].pulse(3 + i * .95); s.icon('check', stops[i].x + 68, 332, { size: 44 }).enter(3.1 + i * .95, 'pop').over = stops[i]; });
  s.link(stops[3], cluster, { from: 'bottom', to: 'top', kind: 'arrow', color: Kit.theme.accent }).draw(6.5, .5).send(7, { dur: .5, color: Kit.theme.accent });
  s.cue(0, 'Jin changes one file.').cue(2.3, 'It passes four stops, and each one can stop it.').cue(6.2, 'Only then does it run for customers.');
});

Kit.scene({ title: 'Approve, then *build*', chapter: [3, 6, 'Infrastructure as code'], duration: 11 }, s => {
  const pr = s.review(520, 340, 780, { title: 'Add a test copy', n: 18, file: 'network.tf', add: 12, del: 0, look: 'ada', by: 'Nia approved this change' }).enter(.2);
  pr.status.enter(1.4, 'pop');
  const term = s.terminal(520, 690, 780, 350, ['$ terraform apply', 'Plan: 3 to add, 0 to change, 0 to destroy.', '# network.test: creating...', '# server.web[0]: creating...', '# server.web[1]: creating...', '+ Apply complete! Resources: 3 added.'], { title: 'parcels-infra' }).enter(1.9);
  const end = term.play(2.6);
  s.zone(1430, 548, 740, 632, { solid: true, title: 'Test copy', note: 'parcels-test', color: Kit.theme.chapters[3] }).enter(3.9);
  s.zone(1430, 577, 670, 510, { title: 'network 10.40.0.0/16' }).enter(4.5);
  s.icon('server', 1430, 500, { label: 'web[0]' }).enter(5, 'pop');
  s.icon('server', 1430, 680, { label: 'web[1]' }).enter(5.4, 'pop');
  s.cue(0, 'A teammate reads the change first.').cue(2.6, 'Then one command builds exactly what was approved.');
});
