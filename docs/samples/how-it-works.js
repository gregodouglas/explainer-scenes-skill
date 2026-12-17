// The README's hero: how this skill works, drawn with this skill.
Kit.diagram({ title: 'How *explainer-scenes* works', subtitle: 'The agent writes one small file; check renders it in Chrome and lists what to fix', size: [1200, 'fit'], loop: 10 }, d => {
  const C = Kit.theme.chapters;
  d.zone(720, 715, 840, 300, { title: 'scenes.mjs', titleAt: 660, color: C[0] });
  const you = d.person(125, 330, 'hana', { name: 'You', role: 'plain words', size: 120 });
  const agent = d.box(505, 330, 260, 130, { icon: 'chip', iconSize: 44, title: 'Coding agent', sub: 'any harness' });
  const file = d.box(965, 330, 260, 130, { icon: 'file', iconSize: 44, title: 'diagram.js', sub: 'the source' });
  const check = d.box(965, 730, 260, 130, { icon: 'check', iconSize: 44, title: 'check', sub: 'what to fix', color: C[0] });
  const still = d.box(505, 730, 260, 130, { icon: 'chart', iconSize: 44, title: 'still', sub: 'look.png', color: C[0] });
  const out = d.box(680, 1030, 460, 130, { icon: 'mail', title: 'GIF, HTML, PNG, SVG', sub: 'for newsletters, docs and posts', color: C[1] });
  d.sequence([
    d.link(you, agent, { step: 1, label: 'ask' }),
    d.link(agent, file, { step: 2, label: 'write' }),
    d.link(file, check, { step: 3, label: 'render' }),
    d.link(check, agent, { step: 4, label: 'fix list' }),
    d.link(check, still, { step: 5, label: 'clean' }),
    d.link(still, agent, { step: 6, label: 'look' }),
    d.link(still, out, { step: 7, label: 'export' }),
    d.link(out, you, { from: 'left', to: 'bottom', bend: true, step: 8, label: 'ready' }),
  ]);
});
