// Looping diagrams. One picture per Kit.diagram; export each with --scene N.

// Pattern 1: numbered flow. A dot walks the steps once per loop.
// Arrows point from the caller: controllers, scheduler and kubelet watch the API server and write back to it.
Kit.diagram({ title: 'What happens after *kubectl apply*?', subtitle: 'Controllers, scheduler and kubelet all work through the API server', size: [1200, 1290], loop: 9 }, d => {
  const C = Kit.theme.chapters;
  d.zone(770, 490, 740, 590, { title: 'control plane', color: C[0] });
  d.zone(600, 1045, 1080, 330, { title: 'worker node', color: C[1] });
  const nia = d.person(150, 350, 'ada', { name: 'Nia', role: 'engineer' });
  const api = d.box(600, 370, 290, 130, { icon: 'gear', title: 'API server', sub: 'checks and saves' });
  const etcd = d.icon('database', 1030, 350, { label: 'etcd', size: 104 });
  const ctrl = d.box(600, 680, 270, 130, { icon: 'clock', title: 'Controllers', sub: 'compare and fix' });
  const sched = d.box(975, 680, 280, 130, { icon: 'balancer', title: 'Scheduler', sub: 'finds a node' });
  const kubelet = d.box(255, 1060, 260, 130, { icon: 'chip', title: 'kubelet', sub: 'runs this node', color: C[1] });
  const runtime = d.box(715, 1060, 250, 130, { icon: 'container', title: 'Runtime', sub: 'containerd', color: C[1] });
  const pods = d.icon('box', 1058, 1045, { label: 'pods', size: 104 });
  d.sequence([
    d.link(nia, api, { step: 1, label: 'YAML' }),
    d.link(api, etcd, { step: 2, label: 'save' }),
    d.link(ctrl, api, { step: 3, label: 'add pods' }),
    d.link(sched, api, { from: 'top', to: 'bottom', bend: true, shiftTo: 95, step: 4, label: 'pick a node', labelAt: .38 }),
    d.link(kubelet, api, { from: 'top', to: 'left', bend: true, shiftTo: 42, step: 5, label: 'my pods?', labelAt: .4 }),
    d.link(kubelet, runtime, { step: 6, label: 'start' }),
    d.link(runtime, pods, { step: 7, label: 'run' }),
  ]);
});

// Pattern 2: side-by-side comparison. Same layout in each panel, so only the behaviour differs.
Kit.diagram({ title: 'Four ways to *share traffic*', subtitle: 'How a load balancer picks the next server', size: [1200, 1310], loop: 6 }, d => {
  const C = Kit.theme.chapters;
  const panel = (cx, cy, color, title, note, tags, plan) => {
    d.zone(cx, cy, 525, 525, { solid: true, title, color });
    const lb = d.tile(cx, cy - 112, { icon: 'balancer', size: 100 });
    const servers = [-165, 0, 165].map((dx, i) => d.icon('rack', cx + dx, cy + 98, { label: tags[i], size: 112 }));
    const links = servers.map((sv, i) => d.link(lb, sv, { from: 'bottom', to: 'top', bend: i !== 1, color, shiftFrom: (i - 1) * 24 }));
    plan.forEach(([to, label, dot], i) => { const t = .15 + i * (5.6 / plan.length); links[to].send(t, { dur: .85, label, color: dot || color }); servers[to].pulse(t + .8); });
    d.text(cx, cy + 222, 450, note, { size: 22, weight: 600 });
  };
  const n = k => Array.from({ length: k }, (_, i) => String(i + 1));
  panel(322, 440, C[0], 'Round robin', 'Take turns, in order', ['A', 'B', 'C'], n(6).map((l, i) => [i % 3, l]));
  panel(878, 440, C[1], 'Weighted', 'Bigger servers get more turns', ['weight 3', 'weight 2', 'weight 1'], n(6).map((l, i) => [[0, 1, 0, 2, 1, 0][i], l]));
  panel(322, 995, C[3], 'Least connections', 'Go to whoever is least busy', ['9 open', '2 open', '7 open'], n(4).map(l => [1, l]));
  panel(878, 995, C[4], 'IP hash', 'Same client, same server', ['A', 'B', 'C'], [[0, 'Ann', C[0]], [2, 'Bo', C[2]], [0, 'Ann', C[0]], [1, 'Cy', C[1]], [2, 'Bo', C[2]], [1, 'Cy', C[1]]]);
});

// Pattern 3: layers. Full-width rows, each resting on the one below; dots show what crosses the layers.
Kit.diagram({ title: "What's under a *container*?", subtitle: 'Each container gets a private view of one shared kernel', size: [1200, 1120], loop: 6 }, d => {
  const C = Kit.theme.chapters;
  d.zone(600, 340, 1080, 250, { title: 'container', color: C[0], dashed: true });
  const app = d.box(340, 360, 400, 130, { icon: 'globe', title: 'Your app', sub: 'web server, port 8080' });
  const files = d.box(860, 360, 400, 130, { icon: 'file', title: 'Its own files', sub: 'libraries, /etc, /tmp' });
  const runtime = d.box(860, 640, 400, 130, { icon: 'container', title: 'Runtime', sub: 'containerd and runc', color: C[3] });
  d.zone(600, 955, 1080, 230, { title: 'host', color: C[1] });
  const kernel = d.box(600, 975, 960, 120, { icon: 'chip', title: 'Linux kernel', sub: 'one copy, shared by every container', color: C[1] });
  d.link(app, kernel, { from: 'bottom', to: 'top', step: 1, label: 'system calls', labelAt: .4 }).cycle({ n: 3, color: Kit.theme.accent });
  d.link(runtime, files, { step: 2, label: 'unpacks' });
  d.link(runtime, kernel, { step: 3, label: 'namespaces,\ncgroups', labelAt: .32 });
});

// Pattern 4: message flow. Parties across the top, a lifeline under each, numbered messages down the page.
// lanes.msg() stacks each message one row lower, so there are no y positions to work out.
Kit.diagram({ title: 'How *Sign in with…* works', subtitle: 'OAuth 2.0 authorization code flow with PKCE', size: [1200, 1300], loop: 10 }, d => {
  const C = Kit.theme.chapters;
  const browser = d.box(220, 250, 310, 110, { icon: 'laptop', title: 'Browser', sub: 'you' });
  const app = d.box(600, 250, 310, 110, { icon: 'globe', title: 'App', sub: 'shop.example.com', color: C[1] });
  const auth = d.box(980, 250, 310, 110, { icon: 'key', title: 'Auth server', sub: 'id.example.com', color: C[3] });
  const L = d.lanes([browser, app, auth]);
  const steps = [
    L.msg(browser, app, { step: 1, label: 'Sign in' }),
    L.msg(app, browser, { step: 2, label: 'Go to login', note: 'with a code challenge', reply: true }),
    L.msg(browser, auth, { step: 3, label: 'Log in, approve', note: 'password and consent stay here' }),
    L.msg(auth, browser, { step: 4, label: 'Back, with a code', reply: true }),
    L.msg(browser, app, { step: 5, label: 'Here is the code' }),
  ];
  L.group('server to server', { color: C[3] }, () => {
    steps.push(L.msg(app, auth, { step: 6, label: 'Code + verifier', note: 'proves the same app asked' }));
    steps.push(L.msg(auth, app, { step: 7, label: 'Tokens', reply: true }));
  });
  steps.push(L.msg(app, browser, { step: 8, label: 'Signed in', note: 'session cookie, never the tokens' }));
  d.sequence(steps);
});
