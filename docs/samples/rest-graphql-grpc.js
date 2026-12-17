// Made by a fresh agent (Claude Sonnet) with this skill, from one prompt:
// "Make an animated diagram comparing REST, GraphQL and gRPC side by side (how a client fetches a user and their orders in each), for our engineering newsletter."
// Edits since: canvas height raised 30px after a newer check flagged the footer.
Kit.diagram({ title: 'REST vs GraphQL vs *gRPC*', subtitle: 'Fetching a user and their orders', size: [1200, 'fit'], loop: 8,
  footer: 'api.example.com · engineering newsletter' }, d => {
  const C = Kit.theme.chapters;
  const panel = (cx, color, title, serverSub, calls, summary, tone) => {
    d.zone(cx, 710, 350, 1040, { solid: true, title, color });
    const cl = d.box(cx, 340, 270, 110, { icon: 'laptop', title: 'Client', sub: 'mobile app', color });
    const sv = d.box(cx, 830, 270, 110, { icon: 'server', title: 'API', sub: serverSub, color });
    calls.forEach((c, i) => {
      const k = calls.length;
      const shift = k === 1 ? 0 : (i === 0 ? -60 : 60);
      const l = d.link(cl, sv, { from: 'bottom', to: 'top', shift, step: i + 1, labelAt: .5, color });
      const t = c.t;
      l.send(t, { dur: 1, color });
      sv.pulse(t + 1);
      l.send(t + 1.4, { dur: 1, back: true, color: Kit.theme.ok });
    });
    d.text(cx, 960, 300, calls.map((c, i) => (i + 1) + '  ' + c.label.replace('\n', ' ')).join('\n'), { size: 22, weight: 600, align: 'center' });
    d.pill(cx, 1150, summary, tone);
  };
  panel(220, C[0], 'REST', '2 endpoints',
    [{ label: 'GET\n/users/42', t: .3, body: '' }, { label: 'GET\n/users/42/orders', t: 3.6, body: '' }],
    '2 round trips', 'warn');
  panel(600, C[1], 'GraphQL', '/graphql',
    [{ label: 'POST query\nuser + orders', t: .3, body: '' }],
    '1 round trip', 'ok');
  panel(980, C[2], 'gRPC', 'HTTP/2',
    [{ label: 'GetUser()', t: .3, body: '' }, { label: 'ListOrders()', t: .9, body: '' }],
    '2 calls, 1 connection', 'info');
  d.text(220, 1070, 290, 'Fixed shape per endpoint. Chain calls for related data.', { size: 20, align: 'center' });
  d.text(600, 1070, 290, 'Client names the fields it wants. One JSON reply.', { size: 20, align: 'center' });
  d.text(980, 1070, 290, 'Typed binary calls, multiplexed on one connection.', { size: 20, align: 'center' });
});
