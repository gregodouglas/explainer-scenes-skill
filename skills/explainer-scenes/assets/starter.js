// Four objects placed by hand. For steps in order, rows by columns, layers or messages between parties, start from
// `scenes.mjs new file.js --kind flow|matrix|tiers|lanes` instead: the kit places everything. For other rows or
// columns of boxes, use d.grid and zone({ around }) (references/components.md). Links leaving one side of an
// object at one point are spread apart for you, as the two from the website are here.
Kit.diagram({ title: 'How a *cache* saves a trip', subtitle: 'Ask the fast copy first', footer: '', size: [1200, 'fit'], loop: 5 }, d => {
  const user = d.person(150, 390, 'hana', { name: 'Bea', role: 'visitor' });
  const app = d.box(560, 390, 260, 130, { icon: 'globe', title: 'Website', sub: 'needs a price' });
  const cache = d.box(990, 270, 260, 130, { icon: 'chip', title: 'Cache', sub: 'fast copy', color: Kit.theme.chapters[1] });
  const db = d.icon('database', 990, 580, { label: 'database', sub: 'slow, always right' });
  d.sequence([
    d.link(user, app, { step: 1, label: 'visit' }),
    d.link(app, cache, { bend: true, step: 2, label: 'look' }),
    d.link(app, db, { bend: true, step: 3, label: 'if missing', labelAt: .4 }),
  ]);
});
