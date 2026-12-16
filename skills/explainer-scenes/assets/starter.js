Object.assign(Kit.theme, { accent: '#E0532F' });

Kit.diagram({ title: 'How a *cache* saves a trip', subtitle: 'Ask the fast copy first', footer: '', size: [1200, 860], loop: 5 }, d => {
  const user = d.person(150, 400, 'hana', { name: 'Bea', role: 'visitor' });
  const app = d.box(530, 400, 250, 130, { icon: 'globe', title: 'Website', sub: 'needs a price' });
  const cache = d.box(970, 290, 260, 130, { icon: 'chip', title: 'Cache', sub: 'fast copy', color: Kit.theme.chapters[1] });
  const db = d.icon('database', 970, 600, { label: 'database', sub: 'slow, always right' });
  d.sequence([
    d.link(user, app, { step: 1, label: 'visit' }),
    d.link(app, cache, { bend: true, shiftFrom: -20, step: 2, label: 'look' }),
    d.link(app, db, { bend: true, shiftFrom: 20, step: 3, label: 'if missing' }),
  ]);
});
