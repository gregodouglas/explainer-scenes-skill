// Steps in order: d.flow places the boxes in a row, or a snake of rows when they don't fit, and numbers the arrows.
// Change the steps and the labels (one per arrow); the kit does every position. references/components.md, Whole layouts.
Kit.diagram({ title: 'From *git push* to production', subtitle: 'What the pipeline does with each commit', loop: 8 }, d => {
  d.flow([
    ['Push', 'to main', 'box'], ['Build', 'image per commit', 'gear'], ['Test', 'unit and e2e', 'bug'],
    ['Scan', 'known CVEs', 'shield'], ['Stage', 'smoke tests', 'cloud'], ['Release', 'canary 5%', 'rack'],
  ], { labels: ['webhook', 'image', 'pass', 'clean', 'healthy'] });
});
