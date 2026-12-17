// Four objects placed by hand. For rows or columns of boxes, place them with d.grid and fit zones with
// zone({ around }) instead (references/components.md, Placing objects; pattern 6 in assets/examples/diagrams.js).
Kit.diagram({ title: 'How a *cache* saves a trip', subtitle: 'Ask the fast copy first', footer: '', size: [1200, 'fit'], loop: 5 }, d => {
  const user = d.person(150, 390, 'hana', { name: 'Bea', role: 'visitor' });
  const app = d.box(560, 390, 260, 130, { icon: 'globe', title: 'Website', sub: 'needs a price' });
  const cache = d.box(990, 270, 260, 130, { icon: 'chip', title: 'Cache', sub: 'fast copy', color: Kit.theme.chapters[1] });
  const db = d.icon('database', 990, 580, { label: 'database', sub: 'slow, always right' });
  d.sequence([
    d.link(user, app, { step: 1, label: 'visit' }),
    d.link(app, cache, { bend: true, shiftFrom: -20, step: 2, label: 'look' }),
    d.link(app, db, { bend: true, shiftFrom: 20, step: 3, label: 'if missing', labelAt: .4 }),
  ]);
});
