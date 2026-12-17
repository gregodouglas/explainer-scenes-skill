// Made by a fresh agent (Claude Sonnet) with this skill, from one prompt:
// "Make an animated diagram of how webhook delivery with retries works, for our engineering newsletter."
// Edits since: none.
Kit.diagram({ title: 'How *webhook retries* work', subtitle: 'At-least-once delivery with exponential backoff', size: [1200, 'fit'], loop: 10 }, d => {
  const C = Kit.theme.chapters;
  const sender = d.box(330, 250, 340, 110, { icon: 'server', title: 'Sender', sub: 'api.example.com' });
  const recv = d.box(870, 250, 340, 110, { icon: 'cloud', title: 'Receiver', sub: 'hooks.shop.example.net', color: C[1] });
  const L = d.lanes([sender, recv]);
  const steps = [];
  L.note('Order paid', { over: sender, sub: 'event queued' });
  steps.push(L.msg(sender, recv, { step: 1, label: 'POST /hooks' }));
  steps.push(L.msg(recv, sender, { step: 2, label: '500 error', reply: true, color: Kit.theme.bad }));
  L.note('Wait 1 minute', { over: sender });
  steps.push(L.msg(sender, recv, { step: 3, label: 'Retry 1' }));
  steps.push(L.msg(recv, sender, { step: 4, label: '503 busy', reply: true, color: Kit.theme.bad }));
  L.note('Wait 5 minutes', { over: sender });
  steps.push(L.msg(sender, recv, { step: 5, label: 'Retry 2' }));
  steps.push(L.msg(recv, sender, { step: 6, label: '200 OK', reply: true, color: Kit.theme.ok }));
  L.note('Mark delivered', { over: sender });
  d.sequence(steps);
});
