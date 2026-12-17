// Rows by columns: phases by team, options by feature, before and after. d.matrix places every box on one grid,
// fits a titled band round each row, and walks a dot down the numbered rows. references/components.md, Whole layouts.
Kit.diagram({ title: 'A year of *security* work', subtitle: 'What IT, developers and leadership do in each quarter', loop: 8 }, d => {
  d.matrix({
    cols: ['IT', 'Developers', 'Leadership'],
    rows: [['Assess', 'Q1'], ['Harden', 'Q2'], ['Detect', 'Q3'], ['Respond', 'Q4']],
    cells: [ // one [title, second line, icon] per column; null leaves a cell empty
      [['Asset list', 'every laptop', 'laptop'], ['Dependency audit', 'known CVEs', 'bug'], ['Risk register', 'top ten risks', 'file']],
      [['MFA everywhere', 'no exceptions', 'key'], ['Secrets vault', 'out of the code', 'lock'], ['Policy sign-off', 'acceptable use', 'check']],
      [['Central logs', '90 days kept', 'chart'], ['Alerts in CI', 'block on high', 'bell'], ['Monthly report', 'one page', 'mail']],
      [['Runbooks', 'who calls whom', 'gear'], ['Game day', 'practise a breach', 'shield'], ['Tabletop', 'with the board', 'clock']],
    ],
  });
});
