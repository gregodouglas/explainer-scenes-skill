// Layers stacked top to bottom: architecture tiers, a network stack. d.tiers draws a band per layer with its name
// on the left, and links: [from title, to title, label] draws numbered links a dot walks in order.
// references/components.md, Whole layouts.
Kit.diagram({ title: 'A *three-tier* web app', subtitle: 'Who talks to whom', loop: 6 }, d => {
  d.tiers([
    { title: 'Edge', note: 'public', items: [['CDN', 'static files', 'globe'], ['Load balancer', 'TLS ends here', 'balancer']] },
    { title: 'App', note: 'private subnet', items: [['Web', '3 replicas', 'server'], ['API', '4 replicas', 'gear'], ['Workers', 'queue jobs', 'chip']] },
    { title: 'Data', items: [['Postgres', 'primary + replica', 'database'], ['Redis', 'sessions', 'chip'], ['S3', 'uploads', 'bucket']] },
  ], { links: [['Load balancer', 'API', 'HTTPS'], ['API', 'Postgres', 'SQL'], ['API', 'Redis', 'cache'], ['Workers', 'S3', 'put']] });
});
