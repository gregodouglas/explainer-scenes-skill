// Made by a fresh agent (Claude Sonnet) with this skill, from one prompt:
// "Make an animated diagram showing how a CDN serves a web page, both a cache hit and a cache miss, for our engineering newsletter."
// Edits since: canvas height raised 30px after a newer check flagged the footer.
Object.assign(Kit.theme, { accent: '#E0532F' });

Kit.diagram({ title: 'How a *CDN* serves a page', subtitle: 'Cache hit above, cache miss below', footer: 'engineering newsletter', size: [1200, 'fit'], loop: 9 }, d => {
  const green = Kit.theme.chapters[1], blue = Kit.theme.chapters[0];
  // Panel 1: cache hit
  d.zone(600, 395, 1080, 370, { title: 'Cache hit: the edge already has it', color: green });
  const u1 = d.icon('laptop', 185, 410, { label: 'Browser', sub: 'GET /logo.png' });
  const e1 = d.box(600, 410, 260, 140, { icon: 'server', title: 'CDN edge', sub: 'copy in cache', color: green });
  d.icon('database', 1030, 410, { label: 'Origin', sub: 'not contacted', size: 90 }).dim(0);
  const h1 = d.link(u1, e1, { step: 1, label: 'request', shift: -26, labelAt: .5 });
  const h2 = d.link(e1, u1, { step: 2, label: 'copy', shift: 26, labelAt: .5 });

  // Panel 2: cache miss
  d.zone(600, 820, 1080, 320, { title: 'Cache miss: the edge fetches and keeps it', color: blue });
  const u2 = d.icon('laptop', 185, 800, { label: 'Browser', sub: 'GET /new.png' });
  const e2 = d.box(600, 800, 260, 140, { icon: 'server', title: 'CDN edge', sub: 'cache empty', color: blue });
  const o2 = d.icon('database', 1030, 800, { label: 'Origin', sub: 'example.com' });
  const m1 = d.link(u2, e2, { step: 1, label: 'request', shift: -26, labelAt: .5 });
  const m2 = d.link(e2, o2, { step: 2, label: 'fetch', shift: -26, labelAt: .5 });
  const m3 = d.link(o2, e2, { step: 3, label: 'file', shift: 26, labelAt: .5 });
  const m4 = d.link(e2, u2, { step: 4, label: 'serve', shift: 26, labelAt: .5 });

  d.sequence([h1, h2, m1, m2, m3, m4]);
});
