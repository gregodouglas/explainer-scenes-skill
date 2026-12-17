// Rows by columns: phases by team, options by feature, before and after. d.matrix places every box on one grid,
// fits a titled band round each row, and walks a dot down the numbered rows. references/components.md, Whole layouts.
Kit.diagram({ title: 'DevOps *learning roadmap*', subtitle: 'What the whole team, Ops and Devs learn in each phase', loop: 8 }, d => {
  d.matrix({
    cols: ['Whole team', 'IT / Ops', 'Developers'],
    rows: [['Foundations', 'month 1'], ['Automate', 'months 2-3'], ['Ship', 'months 4-5'], ['Run', 'month 6']],
    cells: [ // one [title, second line, icon] per column; null leaves a cell empty
      [['The Phoenix Project', 'read together', 'file'], ['Linux basics', 'shell, users', 'server'], ['Git', 'branches, PRs', 'box']],
      [['Pipelines', 'what CI/CD is', 'gear'], ['Terraform', 'infra as code', 'cloud'], ['Containers', 'Docker basics', 'container']],
      [['Code review', 'small changes', 'check'], ['Kubernetes', 'deploy, scale', 'rack'], ['Testing', 'unit to e2e', 'bug']],
      [['Blameless reviews', 'learn from outages', 'bell'], ['Monitoring', 'metrics, alerts', 'chart'], ['Feature flags', 'ship dark', 'key']],
    ],
  });
});
