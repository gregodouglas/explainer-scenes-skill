// Who sends what to whom, in order: protocols, logins, API calls. Parties go across the top on a grid;
// d.lanes draws a lifeline under each and L.msg stacks the messages down the page. references/components.md.
Kit.diagram({ title: 'How a *webhook* is delivered', subtitle: 'At-least-once, with a retry', loop: 8 }, d => {
  const C = Kit.theme.chapters, g = d.grid({ cols: 2, top: 200, rowH: 110, gap: 300 });
  const sender = d.box(g.cell(0, 0), { icon: 'server', title: 'Sender', sub: 'api.example.com' });
  const receiver = d.box(g.cell(1, 0), { icon: 'cloud', title: 'Receiver', sub: 'hooks.example.net', color: C[1] });
  const L = d.lanes([sender, receiver]);
  d.sequence([
    L.msg(sender, receiver, { step: 1, label: 'POST /hooks' }),
    L.msg(receiver, sender, { step: 2, label: '503 busy', reply: true, color: Kit.theme.bad }),
    L.msg(sender, receiver, { step: 3, label: 'Retry in 1 min', note: 'same event id' }),
    L.msg(receiver, sender, { step: 4, label: '200 OK', reply: true, color: Kit.theme.ok }),
  ]);
});
