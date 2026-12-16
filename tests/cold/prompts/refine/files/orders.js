Object.assign(Kit.theme, { accent: '#0E7490' });

Kit.diagram({ title: 'What happens when you *place an order*', subtitle: 'From the checkout button to the warehouse', size: [1200, 900], loop: 6 }, d => {
  const C = Kit.theme.chapters;
  const shopper = d.person(150, 380, 'ben', { name: 'Ravi', role: 'shopper' });
  const api = d.box(520, 380, 260, 130, { icon: 'globe', title: 'Orders API', sub: 'checks the cart' });
  const db = d.icon('database', 960, 250, { label: 'orders db', size: 104 });
  const queue = d.box(960, 560, 260, 120, { icon: 'queue', title: 'Queue', sub: 'new orders', color: C[3] });
  const worker = d.box(520, 720, 260, 120, { icon: 'gear', title: 'Warehouse', sub: 'packs and ships', color: C[1] });
  d.sequence([
    d.link(shopper, api, { shift: -22, labelDy: -26, step: 1, label: 'checkout' }),
    d.link(api, shopper, { shift: 22, labelDy: 26, step: 2, label: 'accepted' }),
    d.link(api, db, { bend: true, step: 3, label: 'save' }),
    d.link(queue, worker, { bend: true, step: 4, label: 'pick up' }),
  ]);
});
