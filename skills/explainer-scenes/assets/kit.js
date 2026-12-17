/* Explainer kit: SVG components on a 1920x1080 stage, driven by a seekable timeline.
   Every frame is a pure function of t, so the player, stills and MP4 always match. */
(() => {
const NS = 'http://www.w3.org/2000/svg';
const W = 1920, H = 1080;

const theme = {
  bg: '#FCFCFD', ink: '#111827', muted: '#5B6475', line: '#D5DAE3', card: '#FFFFFF', soft: '#F3F5F9',
  accent: '#E0532F', road: '#CBD3E0', navy: '#172036',
  ok: '#15803D', okBg: '#DCFCE7', warn: '#A16207', warnBg: '#FEF3C7', bad: '#B91C1C', badBg: '#FEE2E2', info: '#1D4ED8', infoBg: '#DBEAFE',
  chapters: ['#2563EB', '#0F8A7E', '#D9602B', '#7C3AED', '#BE185D', '#4D7C0F', '#0369A1', '#B45309', '#4338CA', '#15803D'],
  sans: "'Plus Jakarta Sans Variable','Plus Jakarta Sans',Inter,system-ui,sans-serif",
  mono: "'JetBrains Mono Variable','JetBrains Mono',Menlo,Consolas,monospace",
  brand: null, // SVG string drawn in an 84x84 box, top right
  footer: '',  // default footer line for every diagram
};

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lum = c => { const m = /^#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/i.exec(String(c)); if (!m) return .2; const h = m[1].length === 3 ? [...m[1]].map(x => x + x).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const isCell = v => !!v && typeof v === 'object' && 'x' in v && 'w' in v; // a grid cell or any {x, y, w, h}
const isDark = () => lum(theme.bg) < .3;
const onColor = c => 1.05 / (lum(c) + .05) >= 3 ? '#fff' : '#111827'; // white on a colour unless it is too light to read
const ctx = document.createElement('canvas').getContext('2d');
const measure = (str, size, weight = 500, font = theme.sans) => { ctx.font = `${weight} ${size}px ${font}`; return ctx.measureText(str).width; };

const ease = {
  linear: p => p,
  out: p => 1 - Math.pow(1 - p, 3),
  inOut: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  back: p => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2),
};

/* ---------- markup helpers ---------- */
const rimmed = svg => isDark() ? `<g filter="url(#rim)">${svg}</g>` : svg; // a faint light outline so dark icons show on a dark stage
const text = (x, y, str, o = {}) =>
  `<text x="${x}" y="${y}" font-family="${o.mono ? theme.mono : theme.sans}" font-size="${o.size || 24}" font-weight="${o.weight || 500}" fill="${o.fill || theme.ink}" text-anchor="${o.anchor || 'start'}" xml:space="preserve"${o.spacing ? ` letter-spacing="${o.spacing}"` : ''}>${o.raw ? str : esc(str)}</text>`;
const rect = (x, y, w, h, r = 0, fill = theme.card, stroke = '', sw = 2, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''} ${extra}/>`;
const card = (w, h, r = 18, fill = theme.card, stroke = theme.line) => rect(-w / 2, -h / 2, w, h, r, fill, stroke, 2, 'filter="url(#shadow)"');
const topBar = (w, h, barH, r, fill) => `<path d="M${-w / 2} ${-h / 2 + barH}v${-(barH - r)}a${r} ${r} 0 0 1 ${r} ${-r}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${barH - r}z" fill="${fill}"/>`;
const tones = { ok: ['ok', 'okBg'], warn: ['warn', 'warnBg'], bad: ['bad', 'badBg'], info: ['info', 'infoBg'], plain: ['muted', 'soft'] };
const pillSvg = (x, y, label, tone = 'ok', size = 20) => { // x = left edge, y = centre
  const [fg, bg] = tones[tone] || tones.plain, w = measure(label, size, 700) + size * 1.4;
  return { w, svg: rect(x, y - size * .85, w, size * 1.7, size * .85, theme[bg]) + text(x + w / 2, y + size * .35, label, { size, weight: 700, fill: theme[fg], anchor: 'middle' }) };
};
const cellSpec = v => v == null ? null : typeof v === 'string' ? { title: v } : Array.isArray(v) ? { title: v[0], sub: v[1], icon: v[2] } : v; // 'Title', [title, sub, icon] or {title, ...}
const fitH = (cells, stack, k) => { // a box height that holds the tallest content in a set, as box() lays it out
  const icon = cells.some(c => c && c.icon), subs = Math.max(0, ...cells.map(c => c && c.sub ? String(c.sub).split('\n').length : 0)), z = k || (stack ? 48 : 44);
  return Math.ceil((Math.max((stack && icon ? z + 12 : 0) + 28 + subs * 27, !stack && icon ? z : 0) + 44) / 10) * 10; };
const finder = boxes => title => { const b = boxes.find(n => n && n.peer && n.peer.title === title); if (!b) throw new Error(`no box titled "${title}": ${boxes.filter(Boolean).map(n => `"${n.peer.title}"`).join(', ')}`); return b; };
const fit = (str, max, size, weight, font) => { // shrink, never below 18px
  while (size > 18 && measure(str, size, weight, font) > max) size--;
  return size;
};

const KW = /^(public|private|class|return|const|let|var|function|import|from|export|if|else|for|while|def|async|await|new|resource|variable|module|FROM|RUN|COPY|CMD|EXPOSE|WORKDIR|ENV|SELECT|WHERE|INSERT|INTO|CREATE|TABLE|true|false|null|None|func|package|type|struct)$/;
const highlight = line => {
  const span = (c, s) => `<tspan fill="${isDark() ? ({ '#0F766E': '#5EEAD4', '#8A93A5': '#7D879C', '#B45309': '#FBBF24', '#A21CAF': '#F0ABFC', '#0369A1': '#7DD3FC', '#4338CA': '#A5B4FC' }[c] || c) : c}">${esc(s)}</tspan>`;
  const yml = line.match(/^(\s*(?:- )?)([\w./-]+)(:)(\s.*|)$/);
  const toks = s => s.replace(/("[^"]*"|'[^']*')|((?:#|\/\/)\s.*$)|(@?[A-Za-z_]\w*)|(\d+(?:\.\d+)*)|([\s\S])/g, (m, str, com, word, num) =>
    str ? span('#0F766E', m) : com ? span('#8A93A5', m) : num ? span('#B45309', m) : word ? (KW.test(m) ? span('#A21CAF', m) : m[0] === '@' ? span('#B45309', m) : /^[A-Z]/.test(m) ? span('#0369A1', m) : esc(m)) : esc(m));
  return yml ? esc(yml[1]) + span('#4338CA', yml[2]) + ':' + (yml[4] ? span('#0F766E', yml[4]) : '') : toks(line);
};

/* ---------- node ---------- */
class Node {
  constructor(scene, x, y, svg, box, opts = {}) {
    Object.assign(this, { scene, x, y, tracks: {}, kids: {}, ox: 0, oy: 0 }, opts);
    this.box = box;                     // {x,y,w,h} relative to centre: what roads attach to
    this.full = opts.full || box;       // including labels: what the layout check uses
    this.el = document.createElementNS(NS, 'g');
    this.el.innerHTML = svg;
    (opts.parent || scene.layers[opts.layer || 'nodes']).appendChild(this.el);
    scene.nodes.push(this);
    if (opts.part && !opts.child) scene.snap(this);
  }
  set(prop, t, dur, from, to, e = 'inOut') {
    (this.tracks[prop] ||= []).push({ t, dur, from, to, e });
    this.tracks[prop].sort((a, b) => a.t - b.t);
    return this;
  }
  last(prop, dflt) { const k = this.tracks[prop]; return k ? k[k.length - 1].to : dflt; }
  val(prop, t, dflt) {
    const ks = this.tracks[prop]; if (!ks) return dflt;
    let k = null; for (const c of ks) if (c.t <= t) k = c;
    if (!k) return ks[0].from;
    const p = k.dur ? clamp((t - k.t) / k.dur, 0, 1) : 1;
    return k.from + (k.to - k.from) * ease[k.e](p);
  }
  /* verbs: each takes a start time in seconds and returns the node */
  enter(t, how = 'up') {
    this.set('o', t, .4, 0, 1, 'out');
    if (how === 'up') this.set('dy', t, .55, 34, 0, 'out');
    if (how === 'left') this.set('dx', t, .55, -60, 0, 'out');
    if (how === 'right') this.set('dx', t, .55, 60, 0, 'out');
    if (how === 'pop') this.set('s', t, .5, .7, 1, 'back');
    return this;
  }
  exit(t) { return this.set('o', t, .35, this.last('o', 1), 0); }
  dim(t, to = .25) { return t <= 0 ? this.set('o', 0, 0, to, to) : this.set('o', t, .4, this.last('o', 1), to); } // dim(0): dimmed from the start, no fade
  undim(t) { return this.set('o', t, .4, this.last('o', 1), 1); }
  move(t, x, y, dur = .8) {
    const dx = this.last('dx', 0), dy = this.last('dy', 0);
    return this.set('dx', t, dur, dx, x - this.x).set('dy', t, dur, dy, y - this.y);
  }
  scale(t, to, dur = .6) { return this.set('s', t, dur, this.last('s', 1), to); }
  pulse(t) { return this.set('s', t, .18, 1, 1.07, 'out').set('s', t + .18, .3, 1.07, 1); }
  shake(t) { [[0, -10], [-10, 10], [10, -7], [-7, 0]].forEach(([a, b], i) => this.set('dx', t + i * .07, .07, a, b, 'linear')); return this; }
  apply(t) {
    const o = this.val('o', t, 1), dx = this.val('dx', t, 0), dy = this.val('dy', t, 0), s = this.val('s', t, 1), r = this.val('r', t, 0);
    const tr = `translate(${(this.x + dx).toFixed(2)} ${(this.y + dy).toFixed(2)})` + (r || s !== 1 ? ` translate(${this.ox} ${this.oy}) rotate(${r.toFixed(2)}) scale(${s.toFixed(4)}) translate(${-this.ox} ${-this.oy})` : '');
    const extra = this.custom ? this.custom(t) : '';
    const sig = o.toFixed(3) + tr + extra;
    if (sig !== this.sig) {
      this.sig = sig;
      this.el.setAttribute('transform', tr); this.el.setAttribute('opacity', o.toFixed(3));
      this.el.style.display = o < .004 ? 'none' : '';
    }
    return sig;
  }
}

/* ---------- scene ---------- */
let uid = 0;
class Scene {
  constructor({ title = '', subtitle = '', footer = theme.footer || '', chapter = null, duration = 8, bg, size = [W, H], diagram = false } = {}) {
    if (size === 'fit') size = [1200, 'fit'];
    const fitH = diagram && size[1] === 'fit', cw = size[0], ch = fitH ? 4000 : size[1]; // a fitted height is set once the picture is built
    Object.assign(this, { title, chapter, duration, W: cw, H: ch, fitH, diagram, nodes: [], layers: {}, cues: [], id: 's' + (uid++) });
    const svg = this.svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${cw} ${ch}`); svg.setAttribute('xmlns', NS);
    // diagrams use a hard, faint shadow: soft blurs band and bloat a GIF
    const dk = isDark(), sh = dk ? '#000' : '#1B2540', so = o => dk ? Math.min(.6, o * 4.5) : o; // on a dark stage a shadow needs to be black and stronger to show
    const rim = dk ? '<filter id="rim" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.5" result="d"/><feFlood flood-color="#fff" flood-opacity=".22"/><feComposite in2="d" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>' : '';
    const icons = (typeof Kit.iconDefs === 'function' ? Kit.iconDefs(dk) : Kit.iconDefs || '') + rim;
    svg.innerHTML = diagram ? `<defs><filter id="shadow" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="4" stdDeviation="0" flood-color="${sh}" flood-opacity="${so(.07)}"/></filter><filter id="lift" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="3" stdDeviation="0" flood-color="${sh}" flood-opacity="${so(.08)}"/></filter>${icons}</defs>` + rect(0, 0, cw, ch, 0, bg || theme.bg) : `<defs><filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="${sh}" flood-opacity="${so(.13)}"/></filter>
      <filter id="lift" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="${sh}" flood-opacity="${so(.18)}"/></filter>${icons}</defs>`
      + rect(0, 0, W, H, 0, bg || theme.bg);
    this.bg = svg.lastChild;
    for (const l of ['zones', 'links', 'packets', 'nodes', 'top']) svg.appendChild(this.layers[l] = document.createElementNS(NS, 'g'));
    if (diagram) {
      const m = 60, tw = cw - 2 * m - (theme.brand ? 104 : 0), plain = title.replace(/\*/g, ''), fs = fit(plain, tw, 54, 800, theme.sans);
      const put = (x, y, str, o) => new Node(this, x, y, text(0, 0, str, o), { x: 0, y: -o.size * .8, w: measure(o.raw ? plain : str, o.size, o.weight, theme.sans), h: o.size }, { layer: 'top' });
      if (title) put(m, 92, esc(title).replace(/\*(.+?)\*/g, `<tspan fill="${theme.accent}">$1</tspan>`), { size: fs, weight: 800, raw: true, spacing: -1 });
      if (subtitle) put(m, 138, subtitle, { size: fit(subtitle, tw, 26, 500, theme.sans), weight: 500, fill: theme.muted });
      if (footer) put(m, ch - 34, footer, { size: 21, weight: 600, fill: theme.muted }).footer = true;
      if (theme.brand) new Node(this, cw - m - 84, 44, theme.brand, { x: 0, y: 0, w: 84, h: 84 }, { layer: 'top' });
      for (const n of this.nodes) n.chrome = true; // title, subtitle, footer, logo: not part of the layout balance
      return;
    }
    if (title) {
      const html = esc(title).replace(/\*(.+?)\*/g, `<tspan fill="${theme.accent}">$1</tspan>`);
      this.heading = new Node(this, 112, 136, text(0, 0, html, { size: 62, weight: 800, spacing: '-1.6', raw: true }), { x: 0, y: -50, w: measure(title.replace(/\*/g, ''), 62, 800), h: 64 }, { layer: 'top' });
    }
    if (theme.brand) new Node(this, W - 112 - 84, 76, theme.brand, { x: 0, y: 0, w: 84, h: 84 }, { layer: 'top' });
    if (chapter) this.chapterPill(...chapter);
  }
  chapterPill(n, total, label) {
    const c = theme.chapters[(n - 1) % theme.chapters.length], lw = measure(label, 24, 700);
    const dots = 34 + (total - 1) * 17, w = 70 + lw + 22 + dots + 24, right = W - 112 - (theme.brand ? 108 : 0);
    let x = -w + 70 + lw + 22, d = '';
    for (let i = 1; i <= total; i++) { const dw = i === n ? 34 : 10; d += rect(x, -5, dw, 10, 5, i === n ? c : i < n ? theme.chapters[(i - 1) % theme.chapters.length] + '66' : theme.line); x += dw + 7; }
    return new Node(this, right, 118, rect(-w, -30, w, 60, 30, theme.card, theme.line, 2, 'filter="url(#lift)"') + `<circle cx="${-w + 32}" r="21" fill="${c}"/>`
      + text(-w + 32, 7.5, n, { size: 21, weight: 800, fill: onColor(c), anchor: 'middle' }) + text(-w + 66, 8, label, { size: 24, weight: 700, fill: c }) + d, { x: -w, y: -30, w, h: 60 }, { layer: 'top' });
  }
  node(x, y, svg, w, h, opts) { return new Node(this, x, y, svg, { x: -w / 2, y: -h / 2, w, h }, opts); }
  cue(t, say) { this.cues.push({ t, say }); return this; }

  label(x, y, str, o = {}) {
    const size = o.size || 26, w = measure(str, size, o.weight || 600, o.mono ? theme.mono : theme.sans);
    return this.node(x, y, text(0, size * .35, str, { size, weight: 600, anchor: 'middle', ...o }), w, size * 1.3, { layer: o.layer || 'nodes' });
  }
  /* wrapped paragraph, centred on x,y */
  text(x, y, w, str, o = {}) {
    const size = o.size || 22, weight = o.weight || 500, font = o.mono ? theme.mono : theme.sans, lines = String(str).split('\n').flatMap(par => { const out = ['']; for (const wd of par.split(' ')) { const t = out[out.length - 1]; if (t && measure(t + ' ' + wd, size, weight, font) > w) out.push(wd); else out[out.length - 1] = t ? t + ' ' + wd : wd; } return out; });
    const wide = lines.map(l => [l, measure(l, size, weight, font)]).find(([, lw]) => lw > w + 1); // one word longer than the width can't wrap
    if (wide) this.warn(`text "${wide[0]}" is ${Math.ceil(wide[1] - w)}px wider than its ${w}px width: shorten it, add a space to break it, or set w to ${Math.ceil(wide[1] / 10) * 10}`);
    const lh = size * 1.38, h = lh * lines.length, left = o.align === 'left', ink = Math.min(w, Math.max(0, ...lines.map(l => measure(l, size, weight, font)))); // the check sees the words, not the empty width
    return this.node(x, y, lines.map((l, i) => text(left ? -w / 2 : 0, -h / 2 + lh * (i + .74), l, { fill: theme.muted, anchor: left ? 'start' : 'middle', ...o, size, weight })).join(''), w, h, { full: { x: left ? -w / 2 : -ink / 2, y: -h / 2, w: ink, h } });
  }
  /* component card: icon, title, short line under it. Icon sits left, or on top with o.stack */
  box(x, y, w, h, o) {
    if (isCell(x)) { o = y; ({ x, y, w, h } = x); }
    if (!o || o.title == null) throw new Error('box needs a title: d.box(x, y, w, h, { title })');
    const c = o.color || theme.chapters[0], ic = o.icon && Kit.icons[o.icon]; if (o.icon && !ic) throw new Error(`No icon "${o.icon}"`);
    const k = o.iconSize || (o.stack ? 62 : 54), pic = (cx, cy) => { const z = k / Math.max(ic.w * .72, ic.h); return rimmed(`<g transform="translate(${cx} ${cy}) scale(${z}) translate(${-ic.w / 2} ${-ic.h / 2})">${ic.svg}</g>`); };
    const subs = o.sub ? String(o.sub).split('\n') : [], th = 28 + subs.length * 27, iw = ic ? k * 1.35 : 0;
    let s = rect(-w / 2, -h / 2, w, h, 16, o.fill || theme.card, c, 2.5, 'filter="url(#shadow)"'), tx = 0, ty = -th / 2, anchor = 'middle', room = w - 32;
    if (ic && o.stack) { const all = k + 12 + th; s += pic(0, -all / 2 + k / 2); ty = -all / 2 + k + 12; }
    else if (ic) { s += pic(-w / 2 + 18 + iw / 2, 0); tx = -w / 2 + 18 + iw + 14; anchor = 'start'; room = w - iw - 50; }
    const lines = [[o.title, measure(o.title, 18, 700)], ...subs.map(l => [l, measure(l, 18, 500)])], [wl, widest] = lines.sort((p, q) => q[1] - p[1])[0];
    if (widest > room) this.warn(`box "${o.title}": "${wl}" is ${Math.ceil(widest - room)}px too wide even at the smallest text size: shorten it, or make the box ${Math.ceil((w + widest - room) / 10) * 10} wide${ic ? ', or set a smaller iconSize' : ''}`);
    if ((ic && o.stack ? k + 12 + th : th) > h - 16) this.warn(`box "${o.title}" needs more height`);
    const ts = fit(o.title, room, 26, 700, theme.sans), ss = subs.map(l => fit(l, room, 20, 500, theme.sans));
    s += text(tx, ty + 23, o.title, { size: ts, weight: 700, anchor }).replace('<text', '<text data-r="t"');
    subs.forEach((l, i) => s += text(tx, ty + 51 + i * 27, l, { size: ss[i], fill: theme.muted, anchor }).replace('<text', '<text data-r="s"'));
    const nd = this.node(x, y, s, w, h, { part: true }); // settle() gives boxes of one size, or in one row, the same text sizes
    Object.assign(nd, { peer: { w, h, ts, ss: Math.min(20, ...ss), title: o.title, room } });
    return nd;
  }
  /* Equal columns and rows, so objects line up and share one size. Cells are {x, y, w, h}, centred like every object:
     d.box(g.cell(c, r), {...}), d.icon(name, ...g.at(c, r)), g.cell(c, r, {span: 2}) for a cell two columns wide. */
  grid(o = {}) {
    const cols = o.cols || 3, left = o.left ?? 100, right = o.right ?? this.W - 100, gap = o.gap ?? 80, rowGap = o.rowGap ?? 80, top = o.top ?? 240;
    const hs = Array.isArray(o.rowH) ? o.rowH : null, rh = o.rowH && !hs ? o.rowH : 120, w = (right - left - gap * (cols - 1)) / cols;
    const ht = r => hs ? hs[r] ?? hs[hs.length - 1] : rh, rt = r => { let y = top; for (let i = 0; i < r; i++) y += ht(i) + rowGap; return y; };
    if (w < 150) this.warn(`grid: ${cols} columns between x ${left} and ${right} are only ${Math.floor(w)}px wide: use fewer columns, a smaller gap, or a wider canvas`);
    const g = {
      w, h: rh, cols, left, right, top,
      x: c => left + c * (w + gap) + w / 2,
      y: r => rt(r) + ht(r) / 2,
      at: (c, r) => [g.x(c), g.y(r)],
      cell: (c, r, co = {}) => { const span = co.span || 1, rows = co.rows || 1, l = left + c * (w + gap), t = rt(r), b = rt(r + rows - 1) + ht(r + rows - 1), cw = span * w + (span - 1) * gap;
        return { x: l + cw / 2, y: (t + b) / 2, w: cw, h: b - t }; },
    };
    return g;
  }
  /* ---------- whole layouts from content: the kit places everything ---------- */
  /* rows x columns (roadmap, phases by team, maturity model). cells[r][c]: 'Title', [title, sub, icon] or {title, sub, icon, color}; null leaves a cell empty.
     o: {cols: [heads], rows: [[title, note]], numbered, animate, stack, color, top, left, right, rowH, gap, rowGap} */
  matrix(o) {
    if (!o || !Array.isArray(o.cells) || !o.cells.length) throw new Error('matrix needs cells: d.matrix({ cols, rows, cells: [[...], ...] })');
    const cells = o.cells.map(r => r.map(cellSpec)), nr = cells.length, nc = Math.max(...cells.map(r => r.length), o.cols ? o.cols.length : 0);
    const rows = (o.rows || []).map(r => Array.isArray(r) ? { title: r[0], note: r[1] } : typeof r === 'string' ? { title: r } : r || {});
    const zoned = rows.length > 0, room = rows.some(r => r.title) ? 66 : 30, numbered = o.numbered ?? zoned, heads = !!o.cols;
    const stack = o.stack ?? nc >= 3, flat = cells.flat().filter(Boolean), rowH = o.rowH ?? fitH(flat, stack, o.iconSize);
    const zoneTop = heads ? 254 : 190, top = o.top ?? zoneTop + (zoned ? room : 30), left = o.left ?? (numbered ? 220 : 100);
    const g = this.grid({ cols: nc, left, right: o.right ?? this.W - 100, gap: o.gap ?? 40, top, rowH, rowGap: o.rowGap ?? (zoned ? room + 60 : 60) });
    const color = r => o.color || rows[r]?.color || theme.chapters[r % theme.chapters.length];
    const out = { grid: g, heads: heads ? o.cols.map((t, c) => this.label(g.x(c), top - (zoned ? room : 30) - 32, t, { size: 24, fill: theme.muted })) : [], zones: [], badges: [], rail: [] };
    out.boxes = cells.map((row, r) => row.map((s, c) => s && this.box(g.cell(c, r), { stack, iconSize: o.iconSize || (stack ? 48 : 44), color: color(r), ...s })));
    if (zoned) out.zones = cells.map((_, r) => this.zone({ around: [g.cell(0, r), g.cell(nc - 1, r)], title: rows[r]?.title, note: rows[r]?.note, color: color(r) }));
    if (numbered) out.badges = cells.map((_, r) => this.badge(left - 100, g.y(r), r + 1, color(r)));
    if (o.animate !== false) {
      const pulse = (r, t) => out.boxes[r].forEach(b => b && b.pulse(t));
      if (numbered && nr > 1) {
        out.rail = out.badges.slice(1).map((b, r) => this.link(out.badges[r], b, { color: theme.muted }));
        this.sequence(out.rail); const each = (this.duration - .5) / out.rail.length; // when sequence's dot reaches each badge
        cells.forEach((_, r) => pulse(r, r ? .2 + (r - 1) * each + Math.min(1.2, each * .78) : .1));
      } else cells.forEach((_, r) => pulse(r, .2 + r * (this.duration - .6) / nr));
    }
    out.get = finder(out.boxes.flat());
    return out;
  }
  /* steps in order (pipeline, request path, how-to): one row, or a snake of rows when they don't fit.
     steps: 'Title', [title, sub, icon] or {title, sub, icon, color}. o: {labels: [one per arrow], numbered, animate, zone, cols, top, gap, rowGap} */
  flow(steps, o = {}) {
    if (!Array.isArray(steps) || steps.length < 2) throw new Error('flow needs two or more steps: d.flow([a, b, c], { labels })');
    const ss = steps.map(cellSpec), n = ss.length, labels = o.labels || [], numbered = o.numbered !== false, worded = labels.some(Boolean);
    const widest = Math.max(0, ...labels.map(l => l ? measure(l, 20, 600) + 24 + (numbered ? 38 : 0) : 0)); // a worded label sits above its arrow
    const gap = o.gap ?? (worded ? Math.max(140, Math.ceil((widest + 24) / 10) * 10) : numbered ? 140 : 80), room = o.zone ? 66 : 0, usable = this.W - 160;
    const icon = ss.some(s => s.icon), words = Math.max(...ss.map(s => Math.max(measure(s.title, 22, 700), ...String(s.sub || '').split('\n').map(l => measure(l, 18, 500))))); // the widest text, at the smallest size that reads well
    const wAt = c => Math.min(360, (usable - gap * (c - 1)) / c), stackAt = c => o.stack ?? (icon && (wAt(c) < 260 || words + 112 > wAt(c))), needAt = c => Math.max(180, words + (stackAt(c) || !icon ? 36 : 112));
    let c = Math.min(n, o.cols || 4); while (c > 2 && wAt(c) < needAt(c)) c--; // as many to a row as the words allow; below two, check says to shorten
    const w = wAt(c), span = c * w + gap * (c - 1), left = (this.W - span) / 2;
    const stack = stackAt(c), rowH = o.rowH ?? fitH(ss, stack, o.iconSize);
    const g = this.grid({ cols: c, left, right: left + span, gap, top: o.top ?? 230 + room, rowH, rowGap: o.rowGap ?? (worded ? 150 : numbered ? 110 : 80) });
    const boxes = ss.map((s, i) => { const r = Math.floor(i / c), j = i % c; return this.box(g.cell(r % 2 ? c - 1 - j : j, r), { stack, iconSize: o.iconSize || (stack ? 48 : 44), color: o.color, ...s }); });
    const links = boxes.slice(1).map((b, i) => this.link(boxes[i], b, { step: numbered ? i + 1 : undefined, label: labels[i] || undefined,
      labelDy: labels[i] && Math.floor(i / c) === Math.floor((i + 1) / c) ? -34 : undefined }));
    const zone = o.zone ? this.zone({ around: boxes, title: typeof o.zone === 'string' ? o.zone : undefined, color: o.zoneColor }) : null;
    if (o.animate !== false) this.sequence(links);
    return { grid: g, boxes, links, zone, get: finder(boxes) };
  }
  /* layers stacked top to bottom (architecture tiers, a network stack): a band per layer, its name on the left.
     layers: [{title, note, items: [...]}] or [title, items]. Items as in flow.
     o: {links: [[from title, to title, label], ...] (right-angle links, numbered, a dot walks them in order), numbered, animate, color, gap, rowGap, top} */
  tiers(layers, o = {}) {
    if (!Array.isArray(layers) || !layers.length) throw new Error('tiers needs layers: d.tiers([{ title, items: [...] }, ...])');
    const ls = layers.map(l => Array.isArray(l) ? { title: l[0], items: l[1], note: l[2] } : l).map(l => ({ ...l, items: (l.items || []).map(cellSpec) }));
    const L = 260, R = this.W - 100, inner = R - L - 60, cx = (L + R) / 2, links = o.links || [];
    const gap = k => o.gap ?? (k >= 4 ? 30 : 50), wide = k => Math.min(300, (inner - gap(k) * (k - 1)) / Math.max(1, k)), stacked = l => o.stack ?? (wide(l.items.length) < 240 && l.items.some(s => s.icon));
    const rowH = o.rowH ?? Math.max(...ls.map(l => fitH(l.items, stacked(l), o.iconSize))), rowGap = o.rowGap ?? (links.length ? 150 : 130), top = o.top ?? 250;
    for (const l of ls) if (wide(l.items.length) < 160) this.warn(`tiers: layer "${l.title}" has ${l.items.length} items, leaving each only ${Math.floor(wide(l.items.length))}px: split that layer, or use fewer items`);
    const color = i => ls[i].color || o.color || theme.chapters[i % theme.chapters.length];
    const out = { boxes: [], zones: [], names: [] };
    ls.forEach((l, i) => {
      const y = top + i * (rowH + rowGap) + rowH / 2, k = l.items.length, w = wide(k), x0 = cx - (k * w + (k - 1) * gap(k)) / 2 + w / 2, stack = stacked(l);
      const z = this.zone(cx, y, R - L, rowH + 60, { color: color(i) }); z.band = true; out.zones.push(z); // a full-width band, however few items it holds
      const nm = this.text(170, y, 140, l.title || '', { size: 24, weight: 700, fill: color(i), align: 'left' }), nt = l.note ? this.text(170, y, 140, l.note, { size: 19, align: 'left' }) : null;
      if (nt) { const all = nm.box.h + 4 + nt.box.h; nm.y = y - all / 2 + nm.box.h / 2; nt.y = y + all / 2 - nt.box.h / 2; } // name above note, both measured, centred on the band
      out.names.push(nm, ...(nt ? [nt] : []));
      out.boxes.push(l.items.map((s, j) => this.box(x0 + j * (w + gap(k)), y, w, rowH, { stack, iconSize: o.iconSize || (stack ? 48 : 44), color: color(i), ...s })));
    });
    out.get = finder(out.boxes.flat());
    // between layers: the turn runs just outside the first band, and the label sits beside the last leg, where nothing else runs
    // when two links reach one box, their last legs sit side by side: the labels go on the turn instead
    out.links = links.map(([a, b, label], i) => { const A = out.get(a), B = out.get(b), dir = Math.sign(B.y - A.y), step = o.numbered === false ? undefined : i + 1;
      if (!dir) return this.link(A, B, { step, label });
      const p = A.y + dir * (rowH / 2 + 14), m = A.y + dir * (rowH / 2 + 54), q = B.y - dir * (rowH / 2 + 14), legs = [Math.abs(m - p), Math.abs(B.x - A.x), Math.abs(q - m)], tot = legs[0] + legs[1] + legs[2];
      const shared = links.filter(l => l[1] === b).length > 1 && legs[1] > 160;
      return this.link(A, B, { bend: true, from: dir > 0 ? 'bottom' : 'top', to: dir > 0 ? 'top' : 'bottom', bendAt: m, step, label,
        labelAt: shared ? (legs[0] + legs[1] / 2) / tot : (legs[0] + legs[1] + legs[2] / 2) / tot, labelSide: label && !shared ? 'right' : undefined }); });
    if (o.animate !== false) { if (out.links.length) this.sequence(out.links); else out.boxes.forEach((row, i) => row.forEach(b => b.pulse(.2 + i * (this.duration - .6) / ls.length))); }
    return out;
  }
  /* An object placed within 16px of another's column or row lands on it: a few px out of line is never meant.
     Objects lined up by an edge instead (left, right, top or bottom) stay where they are. */
  snap(n) {
    if (!this.diagram) return;
    const near = (k, dim, apart) => {
      const s = k === 'x' ? 'x' : 'y', ok = m => { const d = Math.abs(m[k] - n[k]); return d > .5 && d <= 16 && apart(m)
        && Math.abs(m[k] + m.box[s] - n[k] - n.box[s]) >= 1.5 && Math.abs(m[k] + m.box[s] + m.box[dim] - n[k] - n.box[s] - n.box[dim]) >= 1.5; };
      const ms = this.nodes.filter(m => m !== n && m.part && !m.child && ok(m)).sort((p, q) => Math.abs(p[k] - n[k]) - Math.abs(q[k] - n[k]));
      if (ms.length) n[k] = ms[0][k];
    };
    near('x', 'w', m => Math.abs(m.y - n.y) > (m.full.h + n.full.h) / 2 - 10);
    near('y', 'h', m => Math.abs(m.x - n.x) > (m.full.w + n.full.w) / 2 - 10);
  }
  /* Links that leave (or reach) one side of an object at one point read as one line: fan them out 40px apart,
     ordered by where their other ends are, so they don't cross. Ends given a shift by hand are left alone. */
  spread() {
    const ls = this.nodes.filter(n => n.route && !n.lane && !n.fixed), groups = new Map();
    for (const l of ls) for (const k of ['from', 'to']) {
      const n = l[k], e = l.ends[k], other = k === 'from' ? l.to : l.from;
      if (!n || !n.box || !n.box.w || l.given[k] != null) continue;
      const along = e.s === 'left' || e.s === 'right' ? 'y' : 'x', key = this.nodes.indexOf(n) + ':' + e.s;
      const toward = along === 'x' ? other.x + other.box.x + other.box.w / 2 : other.y + other.box.y + other.box.h / 2;
      (groups.get(key) || groups.set(key, []).get(key)).push({ l, k, n, along, s: e.s, pos: e[along], toward });
    }
    const moved = new Set();
    for (const g of groups.values()) {
      g.sort((p, q) => p.pos - q.pos);
      const runs = [[g[0]]]; for (const e of g.slice(1)) { const r = runs[runs.length - 1]; if (e.pos - r[r.length - 1].pos < 20) r.push(e); else runs.push([e]); }
      for (const r of runs) { if (r.length < 2) continue;
        r.sort((p, q) => p.toward - q.toward || ls.indexOf(p.l) - ls.indexOf(q.l));
        const n = r[0].n, along = r[0].along, lo = n[along] + n.box[along] + 20, hi = n[along] + n.box[along] + n.box[along === 'x' ? 'w' : 'h'] - 20;
        const sp = Math.min(40, (hi - lo) / (r.length - 1)), half = sp * (r.length - 1) / 2, a = r.findIndex(e => Math.abs(e.toward - e.pos) < 2); // a link straight across keeps its place
        const first = a >= 0 && r[a].pos - a * sp >= lo - .5 && r[a].pos + (r.length - 1 - a) * sp <= hi + .5 ? r[a].pos - a * sp : clamp(r.reduce((s, e) => s + e.pos, 0) / r.length, lo + half, hi - half) - half;
        r.forEach((e, i) => { e.l.spread[e.k] = first + i * sp - e.pos; moved.add(e.l); });
        for (const dir of [-1, 1]) { // bent links heading the same way would share their middle leg: the one going farther turns nearer this object
          const sub = r.filter(e => e.l.bendable && Math.sign(e.toward - e.pos) === dir).sort((p, q) => Math.abs(q.toward - q.pos) - Math.abs(p.toward - p.pos));
          if (sub.length > 1) sub.forEach((e, i) => { e.l.stagger = (e.s === 'bottom' || e.s === 'right' ? 1 : -1) * (i - (sub.length - 1) / 2) * 28; });
        }
      }
    }
    for (const l of moved) l.route();
  }
  /* The picture's extent: objects, zones, lifelines and links, leaving out the title block and footer. */
  extent() {
    const xs = [], ys = [], add = (l, r, t, b) => { xs.push(l, r); ys.push(t, b); };
    for (const n of this.nodes) { if (n.chrome || n.child) continue;
      if (n.zone) add(n.zone.l, n.zone.r, n.zone.t, n.zone.b);
      else if (n.lifeline) add(n.lifeline.x, n.lifeline.x, n.lifeline.top, n.lifeline.bottom);
      else if (n.route) for (let i = 0; i <= 40; i++) { const q = n.at(i / 40); add(q.x, q.x, q.y, q.y); }
      else if (!n.link && n.full.w) add(n.x + n.full.x, n.x + n.full.x + n.full.w, n.y + n.full.y, n.y + n.full.y + n.full.h); }
    return xs.length && { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
  }
  /* Centre the picture across the canvas, and with size: [w, 'fit'] set the height to what it holds. */
  fit() {
    let c = this.extent(); if (!c) return;
    const dx = Math.round(this.W / 2 - (c.l + c.r) / 2);
    if (Math.abs(dx) > 2 && !this.nodes.some(n => n.gateOf)) {
      for (const n of this.nodes) { if (n.chrome || n.child || n.link) continue;
        n.x += dx; n.sig = null;
        if (n.zone) { const Z = n.zone; Z.l += dx; Z.r += dx; for (const [m] of Z.marks) { m.l += dx; m.r += dx; } }
        if (n.lifeline) n.lifeline.x += dx; }
      for (const n of this.nodes) if (n.route) n.route();
      c = this.extent();
    }
    if (this.fitH) {
      const foot = this.nodes.find(n => n.footer), H = Math.max(400, Math.ceil((c.b + (foot ? 100 : 60)) / 10) * 10);
      this.H = H; this.svg.setAttribute('viewBox', `0 0 ${this.W} ${H}`); this.bg.setAttribute('height', H);
      if (foot) { foot.y = H - 34; foot.sig = null; }
    }
  }
  /* After the picture is built: boxes of one size, or side by side in one row, get one title size and one second-line size. */
  settle() {
    if (this.diagram) { this.spread(); this.fit(); }
    const bs = this.nodes.filter(n => n.peer), up = bs.map((_, i) => i), find = i => up[i] === i ? i : (up[i] = find(up[i]));
    const near = (a, b) => Math.abs(a - b) < 1;
    bs.forEach((a, i) => bs.forEach((b, j) => { if (j > i && near(a.peer.h, b.peer.h) && (near(a.peer.w, b.peer.w) || near(a.y, b.y))) up[find(j)] = find(i); }));
    const groups = new Map(); bs.forEach((b, i) => (groups.get(find(i)) || groups.set(find(i), []).get(find(i))).push(b));
    for (const g of groups.values()) { if (g.length < 2) continue;
      const ts = Math.min(...g.map(b => b.peer.ts)), ss = Math.min(...g.map(b => b.peer.ss));
      for (const b of g) { b.el.querySelectorAll('text[data-r="t"]').forEach(e => e.setAttribute('font-size', ts)); b.el.querySelectorAll('text[data-r="s"]').forEach(e => e.setAttribute('font-size', ss)); }
      const by = g.find(b => b.peer.ts === ts), need = Math.ceil((by.peer.w + measure(by.peer.title, 24, 700) - by.peer.room) / 10) * 10;
      if (ts < 22) this.warn(`the ${g.length} boxes ${g.every(b => near(b.y, g[0].y)) ? `in the row at y ${Math.round(g[0].y)}` : `sized ${Math.round(g[0].peer.w)}x${Math.round(g[0].peer.h)}`} share one title size, and "${by.peer.title}" brings it down to ${ts}px: shorten that title, or make the boxes about ${need} wide`);
    }
  }
  badge(x, y, n, color = theme.accent) { return this.node(x, y, `<circle r="19" fill="${color}"/>` + text(0, 7.5, n, { size: 21, weight: 800, fill: onColor(color), anchor: 'middle' }), 38, 38, { layer: 'top' }); }
  /* Walk a dot through links in order, once per loop, pulsing each step's label and target. */
  sequence(links, o = {}) {
    const a = o.start ?? .2, each = (this.duration - a - .3) / links.length;
    links.forEach((l, i) => { const t = a + i * each, d = Math.min(1.2, each * .78); l.send(t, { dur: d, color: o.color || theme.accent }); if (l.tag) l.tag.pulse(t); (Array.isArray(l.to) ? l.to : [l.to]).forEach(n => n.container || n.pulse(t + d - .08)); });
    return this;
  }
  /* Message flow between parties: a dashed lifeline under each, messages stacked top to bottom.
     lanes(parties, {top, gap}) -> .msg(from, to, {step, label, note, reply, color}) .note(str, {sub, over}) .space(px) .group(title, {color}, () => {...}) .end(y) .y */
  lanes(parties, o = {}) {
    const sc = this, xs = new Map(parties.map(p => [p, p.x + p.box.x + p.box.w / 2])), lefts = [...xs.values()].sort((a, b) => a - b);
    const lo = lefts[0], hi = lefts[lefts.length - 1], gap = o.gap ?? 26;
    let y = o.top ?? Math.max(...parties.map(p => p.y + p.full.y + p.full.h)) + 46, bottom = null, used = null;
    const lines = parties.map(p => { // drawn once the last row is known
      const x = xs.get(p), top = p.y + p.box.y + p.box.h + 10, n = this.node(x, top, '<path fill="none" stroke="' + theme.line + '" stroke-width="3" stroke-dasharray="6 8"/>', 0, 0, { layer: 'zones' });
      n.lifeline = { x, top, get bottom() { return bottom ?? y + 4; }, of: p }; let drawn = false;
      n.custom = () => { if (!drawn) { n.el.firstChild.setAttribute('d', `M0 0V${n.lifeline.bottom - top}`); drawn = true; } return ''; };
      return n;
    });
    const L = {
      parties, lines, get y() { return y; },
      space(px) { y += px; return L; },
      end(at) { bottom = at; return L; },
      msg(a, b, mo = {}) {
        if (!xs.has(a) || !xs.has(b)) throw new Error('lanes.msg: both ends must be parties passed to lanes()');
        if (a === b) throw new Error('lanes.msg: a message to itself; use lanes.note() for work done in one place');
        const xa = xs.get(a), xb = xs.get(b), line = y + 45, dir = Math.sign(xb - xa);
        const next = dir > 0 ? lefts.find(v => v > xa) : [...lefts].reverse().find(v => v < xa), room = Math.abs(next - xa), tx = (xa + next) / 2;
        const pa = sc.node(xa, line, '', 0, 0), pb = sc.node(xb, line, '', 0, 0), x0 = xa + dir * 14, x1 = xb - dir * 14;
        const m = sc.link(pa, pb, { kind: mo.reply ? 'flow' : 'arrow', still: true, width: 3.5, color: mo.color || (mo.reply ? theme.muted : theme.chapters[0]), step: mo.step, label: mo.label, labelDy: -26, labelAt: (tx - x0) / (x1 - x0), stepColor: mo.stepColor });
        m.from = a; m.to = b; m.lane = { xa, xb }; if (used) used.push(xa, xb);
        if (m.tag && m.tag.box.w > room - 40) sc.warn(`message "${mo.label || mo.step}" is ${Math.ceil(m.tag.box.w - room + 40)}px too wide for the ${Math.round(room)}px between lifelines: shorten it or move the parties apart`);
        if (mo.note) { m.note = sc.label(tx, line + 30, mo.note, { size: 20, weight: 500, fill: theme.muted }); if (m.note.box.w > room - 30) sc.warn(`note "${mo.note}" is ${Math.ceil(m.note.box.w - room + 30)}px too wide for the ${Math.round(room)}px between lifelines: shorten it`); }
        y = line + (mo.note ? 46 : 8) + gap; return m;
      },
      note(str, no = {}) { // work done in place. over: a party (on its lifeline) or [a, b] (across them); default across all
        const over = no.over == null ? null : [].concat(no.over);
        if (over && over.some(p => !xs.has(p))) throw new Error('lanes.note: over must be a party passed to lanes(), or a list of them');
        const ox = over ? over.map(p => xs.get(p)) : [lo, hi], a = Math.min(...ox), b = Math.max(...ox), tw = Math.max(measure(str, 22, 700), no.sub ? measure(no.sub, 19, 500) : 0) + 48;
        const cx = (a + b) / 2, crosses = w => lefts.some(v => Math.abs(v - cx) < w / 2 + 4), single = over && a === b;
        const w = single || !crosses(tw) ? tw : Math.max(tw, b - a + 80), h = no.sub ? 70 : 46, cy = y + 6 + h / 2; // a note over lifelines covers them all, with room to spare
        const n = sc.node(cx, cy, rect(-w / 2, -h / 2, w, h, 14, no.fill || theme.soft) + text(0, no.sub ? -6 : 8, str, { size: 22, weight: 700, anchor: 'middle', fill: no.color || theme.ink }) + (no.sub ? text(0, 22, no.sub, { size: 19, anchor: 'middle', fill: theme.muted }) : ''), w, h);
        n.overLines = new Set(parties.filter(p => xs.get(p) >= cx - w / 2 && xs.get(p) <= cx + w / 2 && xs.get(p) >= a - 1 && xs.get(p) <= b + 1));
        const near = single && lefts.filter(v => v !== a).map(v => Math.abs(v - a)).sort((p, q) => p - q)[0];
        if (near && w / 2 > near - 24) sc.warn(`lanes note "${str}" is too wide to sit over one lifeline (${Math.ceil(w)}px, ${Math.round(near)}px to the next): shorten it, or set over: [a, b]`);
        y = cy + h / 2 + gap; return n;
      },
      group(title, go = {}, build) { // a zone around the messages built inside
        if (typeof go === 'function') [build, go] = [go, {}];
        const top = y, outer = used; used = []; y += 62; build(); const mine = used.length ? used : lefts; used = outer && outer.concat(mine);
        const a0 = Math.min(...mine), a1 = Math.max(...mine), pad = go.pad ?? 110, l = Math.max(60, a0 - pad), r = Math.min(sc.W - 60, a1 + pad); // only the parties it uses
        const h = y - top - gap + 22, cx = (l + r) / 2, w = r - l, inside = lefts.filter(v => v >= a0 && v <= a1);
        const mids = inside.slice(1).map((v, i) => [v - inside[i], (v + inside[i]) / 2]).sort((p, q) => q[0] - p[0]); // title in the widest gap
        const z = sc.zone(cx, top + h / 2, w, h, { title, color: go.color, dashed: go.dashed, titleAt: go.titleAt ?? (mids[0] ? mids[0][1] : cx) }); z.lanesGroup = true; y = top + h + gap; return z;
      },
    };
    return L;
  }
  pill(x, y, str, tone = 'ok', size = 24) {
    const p = pillSvg(0, 0, str, tone, size);
    return this.node(x, y, `<g transform="translate(${-p.w / 2} 0)">${p.svg}</g>`, p.w, size * 1.7, { layer: 'top' });
  }
  /* shaded icon with a label underneath. names: see Kit.icons */
  icon(name, x, y, o = {}) {
    const ic = Kit.icons[name]; if (!ic) throw new Error(`No icon "${name}". Available: ${Object.keys(Kit.icons).join(', ')}`);
    const k = (o.size || ic.w) / ic.w, w = ic.w * k, h = ic.h * k, lw = o.label ? measure(o.label, 25, 600, theme.mono) : 0, sub = o.sub ? measure(o.sub, 20, 500, theme.mono) : 0;
    const svg = rimmed(`<g transform="scale(${k}) translate(${-ic.w / 2} ${-ic.h / 2})">${ic.svg}</g>`)
      + (o.label ? text(0, h / 2 + 42, o.label, { size: 25, weight: 600, mono: true, anchor: 'middle' }) : '') + (o.sub ? text(0, h / 2 + 72, o.sub, { size: 20, mono: true, fill: theme.muted, anchor: 'middle' }) : '');
    const fw = Math.max(w, lw, sub), fh = h + (o.label ? 50 : 0) + (o.sub ? 30 : 0);
    return this.node(x, y, svg, w, h, { full: { x: -fw / 2, y: -h / 2, w: fw, h: fh }, part: true });
  }
  /* white tile holding any SVG (your logos) or a kit icon */
  tile(x, y, { icon, svg, label, size = 116, viewBox = 24 }) {
    const ic = icon && Kit.icons[icon], s = size * .58;
    const inner = ic ? (k => `<g transform="scale(${k}) translate(${-ic.w / 2} ${-ic.h / 2})">${ic.svg}</g>`)(s / Math.max(ic.w, ic.h)) : `<g transform="scale(${s / viewBox}) translate(${-viewBox / 2} ${-viewBox / 2})">${svg || ''}</g>`;
    const lw = label ? measure(label, 24, 600, theme.mono) : 0, fw = Math.max(size, lw);
    return this.node(x, y, rect(-size / 2, -size / 2, size, size, size * .24, theme.card, theme.line, 2, 'filter="url(#lift)"') + rimmed(inner) + (label ? text(0, size / 2 + 40, label, { size: 24, weight: 600, mono: true, anchor: 'middle' }) : ''), size, size,
      { full: { x: -fw / 2, y: -size / 2, w: fw, h: size + (label ? 48 : 0) }, part: true });
  }
  person(x, y, look, o = {}) {
    const d = o.size || 128, fw = Math.max(d, o.name ? measure(o.name, 27, 700) : 0, o.role ? measure(o.role, 21, 500, theme.mono) : 0);
    return this.node(x, y, `<g transform="scale(${d / 128})">${Kit.avatar(look, this.id + this.nodes.length)}</g>` + (o.name ? text(0, d / 2 + 40, o.name, { size: 27, weight: 700, anchor: 'middle' }) : '')
      + (o.role ? text(0, d / 2 + 70, o.role, { size: 21, mono: true, fill: theme.muted, anchor: 'middle' }) : ''), d, d, { full: { x: -fw / 2, y: -d / 2, w: fw, h: d + (o.name ? 48 : 0) + (o.role ? 30 : 0) }, part: true });
  }
  /* titled environment / cluster / network boundary. Drawn behind nodes. */
  zone(x, y, w, h, o = {}) {
    if (isCell(x)) { o = y || {}; ({ x, y, w, h } = x); }
    else if (x && x.around) { // fit the zone to its contents: zone({ around: [a, b, c], title, pad })
      o = x; const pad = o.pad ?? 30, rs = o.around.map(n => n.zone ? { l: n.zone.l, r: n.zone.r, t: n.zone.t, b: n.zone.b } : isCell(n) && !n.el ? { l: n.x - n.w / 2, r: n.x + n.w / 2, t: n.y - n.h / 2, b: n.y + n.h / 2 } : { l: n.x + n.full.x, r: n.x + n.full.x + n.full.w, t: n.y + n.full.y, b: n.y + n.full.y + n.full.h });
      if (!rs.length) throw new Error('zone({ around }) needs the objects it goes around');
      const l = Math.min(...rs.map(r => r.l)) - pad, r = Math.max(...rs.map(r => r.r)) + pad, t = Math.min(...rs.map(r => r.t)) - (o.solid ? 58 + pad : o.title ? Math.max(pad, 66) : pad), b = Math.max(...rs.map(r => r.b)) + pad;
      x = (l + r) / 2; y = (t + b) / 2; w = r - l; h = b - t;
    }
    const c = o.color || theme.chapters[1], solid = o.solid;
    const svg = solid ? card(w, h, 18) + topBar(w, h, 58, 18, c) + text(-w / 2 + 24, -h / 2 + 38, o.title || '', { size: 25, weight: 800, fill: onColor(c) }) + text(w / 2 - 24, -h / 2 + 37, o.note || '', { size: 21, mono: true, fill: onColor(c), anchor: 'end' })
      : rect(-w / 2, -h / 2, w, h, 18, c + (isDark() ? '1A' : '0D'), c, 2.5, o.dashed ? 'stroke-dasharray="10 9"' : '') + text(o.titleAt != null ? o.titleAt - x : o.titleAlign === 'center' ? 0 : -w / 2 + 24, -h / 2 + 40, o.title || '', { size: 23, weight: 600, mono: true, fill: c, anchor: o.titleAt != null || o.titleAlign === 'center' ? 'middle' : 'start' }) + text(w / 2 - 24, -h / 2 + 40, o.note || '', { size: 20, mono: true, fill: theme.muted, anchor: 'end' });
    const z = this.node(x, y, svg, w, h, { layer: 'zones', container: true }), L = x - w / 2, T = y - h / 2;
    z.zone = { l: L, t: T, r: L + w, b: T + h, title: o.title || '', solid: !!solid };
    const tw = o.title ? measure(o.title, 23, 600, theme.mono) : 0;
    if (o.title) z.zone.head = solid ? { l: L, t: T, r: L + w, b: T + 58 } : o.titleAt != null || o.titleAlign === 'center' ? { l: (o.titleAt ?? x) - tw / 2 - 6, t: T + 14, r: (o.titleAt ?? x) + tw / 2 + 6, b: T + 52 } : { l: L + 18, t: T + 14, r: L + 30 + tw, b: T + 52 };
    if (o.note && !solid) { const nw = measure(o.note, 20, 500, theme.mono); z.zone.notes = { l: L + w - 30 - nw, t: T + 14, r: L + w - 18, b: T + 52 }; }
    z.zone.marks = [[z.zone.head, `the title of zone "${z.zone.title}"`], [z.zone.notes, `the note of zone "${z.zone.title}"`]].filter(m => m[0]);
    return z;
  }
  /* app window. body: {table:{cols,rows}} | {files:[[kind,name,note]], head} | {svg} ; sidebar:{title,items} */
  browser(x, y, w, h, o = {}) {
    if (isCell(x)) { o = y || {}; ({ x, y, w, h } = x); }
    const L = -w / 2, T = -h / 2, bar = 60; let s = card(w, h, 20) + topBar(w, h, bar, 20, theme.soft);
    ['#EF6A5E', '#F4BE4F', '#61C554'].forEach((c, i) => s += `<circle cx="${L + 32 + i * 26}" cy="${T + 30}" r="8" fill="${c}"/>`);
    if (o.url) s += rect(L + 122, T + 11, Math.min(w - 150, measure(o.url, 20, 500, theme.mono) + 44), 38, 19, theme.card) + text(L + 144, T + 37, o.url, { size: 20, mono: true, fill: theme.muted });
    let bx = L + 28, bw = w - 56, by = T + bar;
    if (o.sidebar) {
      const sw = 170; s += `<path d="M${L + 1} ${by}h${sw}v${h - bar - 1}h${-(sw - 19)}a19 19 0 0 1 -19 -19z" fill="${theme.navy}"/>` + text(L + 22, by + 46, o.sidebar.title, { size: fit(o.sidebar.title, sw - 36, 25, 800, theme.sans), weight: 800, fill: '#fff' });
      o.sidebar.items.forEach((it, i) => s += text(L + 22, by + 94 + i * 40, it, { size: 20, weight: 600, fill: i ? '#B9C2D6' : '#fff' }));
      bx += sw; bw -= sw;
    }
    if (o.head) { s += text(bx, by + 46, o.head, { size: 26, weight: 700, fill: theme.info }) + rect(bx, by + 68, bw, 2, 0, theme.line); by += 70; }
    const list = o.table || (o.files && { cols: null, rows: o.files.map(([k, n, note]) => [{ icon: k, t: n }, { muted: note || '' }]) });
    const rows = [];
    if (list) {
      const n = list.rows[0].length, ws = list.widths || Array(n).fill(1), tot = ws.reduce((a, b) => a + b, 0);
      const xs = ws.map((_, i) => bx + bw * ws.slice(0, i).reduce((a, b) => a + b, 0) / tot);
      let y0 = by + 12;
      if (list.cols) { list.cols.forEach((c, i) => s += text(xs[i], by + 42, c.toUpperCase(), { size: 18, weight: 700, fill: theme.muted, spacing: 1 })); s += rect(bx, by + 60, bw, 2, 0, theme.line); y0 = by + 62; }
      const rh = list.rowH || 58;
      list.rows.forEach((r, j) => {
        let g = '';
        r.forEach((c, i) => {
          const cy = rh / 2 + 8, cw = bw * ws[i] / tot - 14;
          if (c && c.pill) g += pillSvg(xs[i], rh / 2, c.pill, c.tone, 19).svg;
          else if (c && c.icon) g += (c.icon === 'dir' ? `<path d="M${xs[i]} ${rh / 2 - 9}q0-3 3-3h7l4 4h10q3 0 3 3v14q0 3-3 3h-21q-3 0-3-3z" fill="#6AA5F2"/>` : `<path d="M${xs[i] + 4} ${rh / 2 - 13}h11l7 7v19h-18z" fill="none" stroke="${theme.muted}" stroke-width="2.2" stroke-linejoin="round"/>`) + text(xs[i] + 40, cy, c.t, { size: 23, weight: 600 });
          else { const str = c && c.muted !== undefined ? c.muted : String(c), mono = /^[$#]?[A-Z0-9][A-Z0-9.,:-]*\d/.test(str); g += text(xs[i], cy, str, { size: fit(str, cw, 22, 500, mono ? theme.mono : theme.sans), mono, fill: c && c.muted !== undefined ? theme.muted : theme.ink }); }
        });
        rows.push([y0 + j * rh, g + rect(bx, rh - 1, bw, 1.5, 0, theme.line)]);
      });
    }
    if (o.svg) s += o.svg;
    const nd = this.node(x, y, s, w, h, { part: true }); nd.rows = rows.map(([ry, g]) => new Node(this, 0, ry, g, { x: 0, y: 0, w: 0, h: 0 }, { parent: nd.el, child: true }));
    const bottom = rows.length ? rows[rows.length - 1][0] + (list.rowH || 58) : 0; if (bottom > h / 2) this.warn(`browser "${o.url || ''}" content is ${Math.ceil(bottom - h / 2)}px taller than its window`);
    return nd;
  }
  /* lines: "$ cmd" typed · "+ ok" green · "! err" red · "# note" dim · anything else is output */
  terminal(x, y, w, h, lines, o = {}) {
    if (isCell(x)) { const c = x; o = w || {}; lines = y; ({ x, y, w, h } = c); }
    const L = -w / 2, T = -h / 2, size = o.size || 23, lh = size * 1.62; let s = card(w, h, 18, '#0B0F19', '#0B0F19') + topBar(w, h, 52, 18, '#1C2233');
    ['#EF6A5E', '#F4BE4F', '#61C554'].forEach((c, i) => s += `<circle cx="${L + 28 + i * 25}" cy="${T + 26}" r="7.5" fill="${c}"/>`);
    s += text(0, T + 33, o.title || 'terminal', { size: 19, mono: true, fill: '#98A2B8', anchor: 'middle' });
    const nd = this.node(x, y, s, w, h, { part: true }), colors = { '+': '#6EE7B7', '!': '#FCA5A5', '#': '#7D879C' };
    nd.lines = lines.map((ln, i) => {
      const k = ln[0], cmd = ln.startsWith('$ '), col = !cmd && ln[1] === ' ' && colors[k], str = cmd || col ? ln.slice(2) : ln, ly = T + 52 + 22 + lh * (i + .7);
      const lw = measure((cmd ? '$ ' : '') + str, size, 500, theme.mono); if (lw > w - 60) this.warn(`terminal line is ${Math.ceil(lw - w + 60)}px too wide: "${str}"`);
      const c = new Node(this, L + 30, ly, cmd ? text(0, 0, `<tspan fill="#6EE7B7">$ </tspan><tspan class="t" fill="#fff">${esc(str)}</tspan>`, { size, weight: 600, mono: true, raw: true }) : text(0, 0, str, { size, mono: true, fill: col || '#C7CEDC' }), { x: 0, y: 0, w: 0, h: 0 }, { parent: nd.el, child: true, cmd, str });
      if (cmd) { const el = c.el.querySelector('.t'); let shown = -1; c.custom = t => { const n = Math.round(c.val('chars', t, str.length)); if (n !== shown) el.textContent = str.slice(0, shown = n); return 'c' + n; }; }
      return c;
    });
    if (74 + lh * lines.length > h) this.warn(`terminal "${o.title || ''}" needs height ${Math.ceil(74 + lh * lines.length + 16)}`);
    /* play(t, from, to): type commands, reveal output. Returns the time it finishes. */
    nd.play = (t, from = 0, to = lines.length, cps = 26) => {
      for (const c of nd.lines.slice(from, to)) {
        c.set('o', t, .12, 0, 1);
        if (c.cmd) { const d = c.str.length / cps; c.set('chars', t + .1, d, 0, c.str.length, 'linear'); t += d + .35; } else t += .24;
      } return t;
    };
    return nd;
  }
  /* code file. Lines starting "+ " or "- " are drawn as a diff when o.diff is true. */
  code(x, y, w, o) {
    const size = o.size || 23, lh = size * 1.6, h = 66 + lh * o.lines.length + 22, L = -w / 2, T = -h / 2, f = 26;
    let s = `<path d="M${L + 10} ${T}H${w / 2 - f}L${w / 2} ${T + f}V${h / 2 - 10}q0 10-10 10H${L + 10}q-10 0-10-10V${T + 10}q0-10 10-10z" fill="${theme.card}" stroke="${theme.line}" stroke-width="2" filter="url(#shadow)"/><path d="M${w / 2 - f} ${T}v${f - 6}q0 6 6 6h${f - 6}z" fill="${theme.line}"/>`
      + text(L + 26, T + 40, o.file, { size: 22, weight: 700, mono: true, fill: theme.accent }) + rect(L + 26, T + 56, w - 52, 2, 0, theme.line);
    o.lines.forEach((ln, i) => {
      const ly = T + 66 + lh * (i + .75), add = o.diff && ln[0] === '+', del = o.diff && ln[0] === '-'; if (add || del) s += rect(L + 2, ly - lh * .72, w - 4, lh, 0, add ? theme.okBg : theme.badBg);
      const lw = measure(ln, size, 500, theme.mono); if (lw > w - 48) this.warn(`code line is ${Math.ceil(lw - w + 48)}px too wide: "${ln}"`);
      s += text(L + 26, ly, add || del ? `<tspan fill="${add ? theme.ok : theme.bad}">${ln[0]}</tspan>${highlight(ln.slice(1))}` : highlight(ln), { size, mono: true, raw: true });
    });
    return this.node(x, y, s, w, h, { part: true });
  }
  /* change-request card: title, number, file line, reviewer */
  review(x, y, w, o) {
    const h = 216, L = -w / 2, p = pillSvg(0, 0, o.status || 'Approved', o.tone || 'ok', 21);
    const nd = this.node(x, y, card(w, h, 18) + `<g transform="translate(${L + 42} -64)" fill="none" stroke="${theme.ink}" stroke-width="3.4"><circle cx="-9" cy="-11" r="5"/><circle cx="-9" cy="11" r="5"/><circle cx="10" cy="11" r="5"/><path d="M-9-6V6M10 6V-4q0-7-7-7H0"/></g>`
      + text(L + 70, -55, `${esc(o.title)} <tspan fill="${theme.muted}" font-weight="500">#${o.n || 1}</tspan>`, { size: 27, weight: 700, raw: true }) + text(L + 28, -14, `${esc(o.file || '')} <tspan fill="${theme.ok}">+${o.add || 0}</tspan> <tspan fill="${theme.bad}">-${o.del || 0}</tspan>`, { size: 21, mono: true, raw: true, fill: theme.muted })
      + rect(L, 10, w, 2, 0, theme.line) + `<g transform="translate(${L + 62} 60) scale(.54)">${Kit.avatar(o.look || 'ada', this.id + 'r' + this.nodes.length)}</g>` + text(L + 112, 68, o.by || '', { size: 24, weight: 600 }), w, h, { part: true });
    nd.status = new Node(this, w / 2 - 28 - p.w / 2, 60, `<g transform="translate(${-p.w / 2} 0)">${p.svg}</g>`, { x: 0, y: 0, w: 0, h: 0 }, { parent: nd.el, child: true });
    return nd;
  }

  /* ---------- links ---------- */
  /* Straight or elbowed path between two nodes. o: {from,to:'left|right|top|bottom', bend, kind:'road'|'line'|'arrow', color, at: position 0-1 of the gate} */
  link(a, b, o = {}) {
    const abs = n => ({ l: n.x + n.box.x, r: n.x + n.box.x + n.box.w, t: n.y + n.box.y, b: n.y + n.box.y + n.box.h, low: n.y + n.full.y + n.full.h, cx: n.x + n.box.x + n.box.w / 2, cy: n.y + n.box.y + n.box.h / 2 });
    const kind = o.kind || (this.diagram ? 'flow' : 'road'), c = o.color || (kind === 'road' ? theme.road : theme.chapters[1]);
    const pointed = kind === 'arrow' || kind === 'flow', sw = o.width || (kind === 'road' ? 24 : kind === 'flow' ? 4 : 5);
    const nd = new Node(this, 0, 0, `<path fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>` + (pointed ? `<path class="h" d="${kind === 'flow' ? 'M-13-9L2 0L-13 9' : 'M-17-11L3 0L-17 11'}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>` : ''), { x: 0, y: 0, w: 0, h: 0 }, { layer: 'links', link: true });
    const path = nd.el.querySelector('path'), head = nd.el.querySelector('.h');
    let len = 0;
    const at = f => path.getPointAtLength(clamp(f, 0, 1) * len);
    const given = { from: o.shiftFrom ?? o.shift, to: o.shiftTo ?? o.shift }; // set by hand; otherwise settle() may spread this end
    Object.assign(nd, { at, from: a, to: b, pointed, given, spread: { from: 0, to: 0 }, bendable: o.bend && o.bendAt == null });
    /* where the ends sit and the path between them; settle() runs it again after spreading ends that share a point */
    nd.route = () => {
      const A = abs(a), B = abs(b), gapX = Math.max(B.l - A.r, A.l - B.r), gapY = Math.max(B.t - A.b, A.t - B.b), horiz = gapX >= gapY;
      // when the smaller node's centre lies within the other's side, both ends share it so the link is straight
      const share = (lo, hi, c) => { const [m, n] = A[hi] - A[lo] < B[hi] - B[lo] ? [A, B] : [B, A]; return m[c] > n[lo] + 30 && m[c] < n[hi] - 30 ? m[c] : null; };
      const sy0 = o.bend ? null : share('t', 'b', 'cy'), sx0 = o.bend ? null : share('l', 'r', 'cx');
      const side = (S, O, forced) => {
        const s = forced || (horiz ? (O.cx > S.cx ? 'right' : 'left') : (O.cy > S.cy ? 'bottom' : 'top')), pad = 14;
        const iy = Math.min(40, (S.b - S.t) / 2), ix = Math.min(40, (S.r - S.l) / 2);
        return s === 'right' || s === 'left' ? { s, x: s === 'right' ? S.r + pad : S.l - pad, y: o.bend ? S.cy : sy0 ?? clamp(O.cy, S.t + iy, S.b - iy) } : { s, y: s === 'bottom' ? S.low + pad : S.t - pad, x: o.bend ? S.cx : sx0 ?? clamp(O.cx, S.l + ix, S.r - ix) };
      };
      const p = side(A, B, o.from), q = side(B, A, o.to);
      nd.ends = { from: { ...p }, to: { ...q } };
      const nudge = (e, v = 0) => { if (e.s === 'left' || e.s === 'right') e.y += v; else e.x += v; };
      nudge(p, given.from ?? nd.spread.from); nudge(q, given.to ?? nd.spread.to);
      let d = `M${p.x} ${p.y}L${q.x} ${q.y}`;
      if (o.bend && (Math.abs(p.x - q.x) > 2 && Math.abs(p.y - q.y) > 2 || p.s === q.s)) {
        // the middle leg sits halfway, or outside both ends when they leave the same side, or at bendAt (x for left/right, y for top/bottom)
        const h1 = p.s === 'left' || p.s === 'right', h2 = q.s === 'left' || q.s === 'right', sx = Math.sign(q.x - p.x), sy = Math.sign(q.y - p.y), out = o.bendOut ?? 48;
        const mid = (a, b, lo) => (o.bendAt ?? (p.s === q.s ? (lo ? Math.min(a, b) - out : Math.max(a, b) + out) : (a + b) / 2)) + (o.bendAt == null ? nd.stagger || 0 : 0), sg = v => Math.sign(v) || 1;
        if (h1 && h2) { const m = mid(p.x, q.x, p.s === 'left'), s1 = sg(m - p.x), s2 = sg(q.x - m), r = Math.min(26, Math.abs(q.y - p.y) / 2, Math.abs(m - p.x), Math.abs(q.x - m)); d = `M${p.x} ${p.y}H${m - s1 * r}Q${m} ${p.y} ${m} ${p.y + sy * r}V${q.y - sy * r}Q${m} ${q.y} ${m + s2 * r} ${q.y}H${q.x}`; }
        else if (!h1 && !h2) { const m = mid(p.y, q.y, p.s === 'top'), s1 = sg(m - p.y), s2 = sg(q.y - m), r = Math.min(26, Math.abs(q.x - p.x) / 2, Math.abs(m - p.y), Math.abs(q.y - m)); d = `M${p.x} ${p.y}V${m - s1 * r}Q${p.x} ${m} ${p.x + sx * r} ${m}H${q.x - sx * r}Q${q.x} ${m} ${q.x} ${m + s2 * r}V${q.y}`; }
        else if (h1) { const r = 26; d = `M${p.x} ${p.y}H${q.x - sx * r}Q${q.x} ${p.y} ${q.x} ${p.y + sy * r}V${q.y}`; }
        else { const r = 26; d = `M${p.x} ${p.y}V${q.y - sy * r}Q${p.x} ${q.y} ${p.x + sx * r} ${q.y}H${q.x}`; }
      }
      path.setAttribute('d', d); len = nd.len = path.getTotalLength(); nd.sig = null;
      if (o.label || o.step) {
        const ls = o.label ? String(o.label).split('\n') : [], fs = 20, tw = Math.max(0, ...ls.map(l => measure(l, fs, 600))), bw = (o.step ? 38 : 0) + (ls.length ? tw + 24 : 0), bh = Math.max(38, ls.length * 26 + 12), la = o.labelAt ?? .5, m = at(la);
        // a shifted straight link has a partner beside it: keep the label off the partner, on the outside
        const moved = given.from || given.to || nd.spread.from || nd.spread.to;
        const m0 = at(clamp(la - .02, 0, 1)), m1 = at(clamp(la + .02, 0, 1)), vert = Math.abs(m1.x - m0.x) < Math.abs(m1.y - m0.y), auto = moved && !o.bend && o.labelDx == null && o.labelDy == null;
        const sideOf = o.labelSide || (auto && vert && ls.length ? (m.x < (A.cx + B.cx) / 2 ? 'left' : 'right') : null), dy = o.labelDy ?? (auto && !vert ? (m.y < (A.cy + B.cy) / 2 ? -26 : 26) : 0);
        const flip = sideOf === 'left' && o.step, cxStep = flip ? bw / 2 - 19 : -bw / 2 + 19, tx = -bw / 2 + (o.step && !flip ? 47 : 12);
        const svg = (ls.length ? rect(-bw / 2, -bh / 2, bw, bh, 19, theme.card, theme.line, 1.5) : '') + (o.step ? `<circle cx="${cxStep}" r="19" fill="${o.stepColor || theme.accent}"/>` + text(cxStep, 7.5, o.step, { size: 21, weight: 800, fill: onColor(o.stepColor || theme.accent), anchor: 'middle' }) : '')
          + ls.map((l, i) => text(tx, -ls.length * 13 + i * 26 + 20, l, { size: fs, weight: 600 })).join('');
        const dx = o.labelDx ?? (sideOf ? (sideOf === 'right' ? 1 : -1) * (o.step ? bw / 2 - 19 : bw / 2 + 10) : 0); // the badge sits on the line, the words to that side
        if (!nd.tag) nd.tag = this.node(m.x + dx, m.y + dy, svg, bw, bh, { layer: 'top', tagOf: nd });
        else { Object.assign(nd.tag, { x: m.x + dx, y: m.y + dy, sig: null }); nd.tag.el.innerHTML = svg; }
      }
    };
    nd.route();
    const beats = Math.max(1, Math.round((o.speed || 60) * this.duration / 24)); // whole dashes per loop, so the last frame meets the first
    nd.custom = t => {
      if (kind === 'flow' && !nd.tracks.p) { path.setAttribute('stroke-linecap', 'butt'); path.setAttribute('stroke-dasharray', '14 10'); const off = o.still ? 0 : -((t / this.duration * beats) % 1) * 24; path.setAttribute('stroke-dashoffset', off.toFixed(2)); if (head) { const e = at(1), b4 = at(1 - 6 / len); head.setAttribute('transform', `translate(${e.x} ${e.y}) rotate(${Math.atan2(e.y - b4.y, e.x - b4.x) * 180 / Math.PI})`); } return 'f' + off.toFixed(2); }
      const pr = nd.val('p', t, 1); path.style.display = pr <= .001 ? 'none' : '';
      if (pr < 1) { path.setAttribute('stroke-dasharray', `${pr * len} ${len + 60}`); } else path.removeAttribute('stroke-dasharray');
      if (head) { const e = at(pr), b4 = at(pr - 6 / len); head.setAttribute('transform', `translate(${e.x} ${e.y}) rotate(${Math.atan2(e.y - b4.y, e.x - b4.x) * 180 / Math.PI})`); head.style.display = pr < .05 ? 'none' : ''; }
      return 'p' + pr.toFixed(4);
    };
    /* cycle(): evenly spaced dots that never stop. o: {n, trips, color, label, offset} */
    nd.cycle = (co = {}) => { const n = co.n || 1, trips = co.trips || 1; for (let i = 0; i < n; i++) { const dot = nd.send(0, { ...co, dur: .01 }), base = Node.prototype.apply; dot.tracks = {}; dot.cyc = true; dot.apply = t => { const f = (t / this.duration * trips + i / n + (co.offset || 0)) % 1, pt = at(f); dot.x = pt.x; dot.y = pt.y; dot.tracks.o = [{ t: -1, dur: 0, from: 0, to: clamp(Math.min(f, 1 - f) * len / 16, 0, 1), e: 'linear' }]; return base.call(dot, t); }; } return nd; };
    nd.draw = (t, dur = .7) => nd.set('p', t, dur, 0, 1);
    /* send(t): a dot travels the path. o: {dur, from, to, color, label, back} */
    nd.send = (t, so = {}) => {
      const col = so.color || theme.chapters[1], lw = so.label ? measure(so.label, 20, 700, theme.mono) + 28 : 0;
      const dot = new Node(this, 0, 0, so.label ? rect(-lw / 2, -19, lw, 38, 19, col) + text(0, 7, so.label, { size: 20, weight: 700, mono: true, fill: onColor(col), anchor: 'middle' }) : `<circle r="19" fill="${col}" opacity=".2"/><circle r="12" fill="${col}"/>`, { x: 0, y: 0, w: 0, h: 0 }, { layer: so.label ? 'top' : 'packets', link: true }); // a labelled dot passes over step badges, not under
      const dur = so.dur || 1.1, f0 = so.from ?? (so.back ? 1 : 0), f1 = so.to ?? (so.back ? 0 : 1), pos = new Node(this, 0, 0, '', {}, { parent: dot.el, child: true });
      pos.set('f', t, dur, f0, f1); dot.set('o', t, .12, 0, 1, 'linear'); if (!so.stay) dot.set('o', t + dur - .1, .12, 1, 0, 'linear');
      const base = dot.apply.bind(dot); dot.apply = tt => { const pt = at(pos.val('f', tt, f0)); dot.x = pt.x; dot.y = pt.y; return base(tt); };
      Object.assign(dot, { end: t + dur, pos, start: t, on: nd }); return dot;
    };
    /* gate(f): barrier standing on the road at fraction f. .open(t) .close(t) */
    nd.gate = (f = .5, go = {}) => {
      // on a steep road the post stands beside it, so the arm crosses the traffic
      const pt = at(f), q1 = at(f - .02), q2 = at(f + .02), steep = Math.abs(q2.y - q1.y) > Math.abs(q2.x - q1.x);
      const g = Kit.gate(), post = this.node(pt.x - (steep ? 46 : 0), pt.y - (steep ? 8 : 30), g.post, 44, 78, { layer: 'top', ox: 0, oy: 38 });
      nd.fixed = true; post.gateOf = nd; post.full = { x: -22, y: -40, w: 44, h: 80 };
      post.arm = new Node(this, 0, -20, g.arm, { x: 0, y: 0, w: 0, h: 0 }, { parent: post.el, child: true });
      const up = -64; post.arm.set('r', -1, 0, go.open ? up : 0, go.open ? up : 0);
      post.open = t => { post.arm.set('r', t, .5, post.arm.last('r', 0), up, 'back'); return post; };
      post.close = t => { post.arm.set('r', t, .4, post.arm.last('r', 0), 0, 'back'); return post; };
      return post;
    };
    return nd;
  }
  warn(m) { (this.warnings ||= []).push(m); }
  renderAt(t) { let s = ''; for (const n of this.nodes) s += n.apply(t) + '|'; return s; }

  /* Boxes off the stage, or covering each other while both are visible. */
  check() {
    const out = [...(this.warnings || [])], seen = new Set(), ns = this.nodes.filter(n => !n.link && !n.child && !n.container && n.full.w);
    const name = n => ([...n.el.querySelectorAll('text')].map(e => e.textContent.trim()).filter(Boolean).join(' ').slice(0, 30) || 'shape') + ` @${Math.round(n.x)},${Math.round(n.y)}`;
    for (let t = 0; t <= this.duration; t += .5) {
      const bs = ns.filter(n => n.val('o', t, 1) > .5).map(n => { const s = n.val('s', t, 1), x = n.x + n.val('dx', t, 0), y = n.y + n.val('dy', t, 0); return { n, l: x + n.full.x * s, r: x + (n.full.x + n.full.w) * s, t: y + n.full.y * s, b: y + (n.full.y + n.full.h) * s }; });
      bs.forEach((a, i) => {
        const past = [['left', 40 - a.l], ['right', a.r - (this.W - 40)], ['top', 30 - a.t], ['bottom', a.b - (this.H - 20)]].filter(([, v]) => v > 0).map(([k, v]) => `${Math.ceil(v)}px past the ${k}`);
        if (past.length) { const m = `off stage or in the margin: ${name(a.n)} is ${past.join(' and ')} edge (margins: 40 at the sides, 30 top, 20 bottom)`; if (!seen.has(m)) { seen.add(m); out.push(`${t}s ${m}`); } }
        for (const b of bs.slice(i + 1)) { if (a.n.over === b.n || b.n.over === a.n || (a.n.gateOf && b.n.gateOf)) continue; const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (ox > 6 && oy > 6) { const m = `overlap ${Math.round(ox)}x${Math.round(oy)}: ${name(a.n)} / ${name(b.n)}`, k = name(a.n) + name(b.n); if (!seen.has(k)) { seen.add(k); out.push(`${t}s ${m}`); } } }
      });
    }
    for (const l of this.nodes.filter(n => n.at)) for (const n of ns) {
      if (n === l.from || n === l.to || n.gateOf || n.tagOf === l || n.over === l.from || n.over === l.to) continue;
      for (let i = 1; i < 60; i++) { const q = l.at(i / 60); if (q.x > n.x + n.full.x && q.x < n.x + n.full.x + n.full.w && q.y > n.y + n.full.y && q.y < n.y + n.full.y + n.full.h) { out.push(`link ${name(l.from)} -> ${name(l.to)} runs behind ${name(n)}`); break; } }
    }
    if (this.diagram) { const low = Math.max(...this.nodes.filter(n => !n.link && !n.child && (n.full.w || n.lifeline)).map(n => n.lifeline ? n.lifeline.bottom : n.y + n.full.y + n.full.h)), spare = this.H - low - (this.nodes.some(n => n.footer) ? 70 : 30);
      if (spare > 140) out.push(`${Math.round(spare)}px of empty canvas at the bottom: set the height in size to about ${Math.ceil((this.H - spare + 40) / 10) * 10}, or use size: [${this.W}, 'fit']`); }
    const zones = this.nodes.filter(n => n.zone), inside = (q, r, pad = 0) => q.x > r.l - pad && q.x < r.r + pad && q.y > r.t - pad && q.y < r.b + pad;
    const absBox = n => ({ l: n.x + n.box.x, r: n.x + n.box.x + n.box.w, t: n.y + n.box.y, b: n.y + n.box.y + n.box.h });
    for (const l of this.nodes.filter(n => n.at)) {
      for (const n of [l.from, l.to]) { // a link that doubles back through one of its own ends
        if (!n || !n.box || !n.box.w) continue; const r = absBox(n);
        for (let i = 4; i < 57; i++) if (inside(l.at(i / 60), r, -4)) { out.push(`link ${name(l.from)} -> ${name(l.to)} passes through ${name(n)}: change from/to, or set bendAt`); break; }
      }
      for (const z of zones) for (const [box, what] of z.zone.marks) for (let i = 1; i < 60; i++) if (inside(l.at(i / 60), box, 4)) { out.push(`link ${name(l.from)} -> ${name(l.to)} crosses ${what}: ${box === z.zone.head ? this.titleRoom(z) : 'route it elsewhere (bendAt, from/to), or move the zone'}`); break; }
      if (l.tag && !l.lane) { const N = 80, ps = Array.from({ length: N + 1 }, (_, i) => l.at(i / N)), T = l.tag, tb = { l: T.x + T.box.x, r: T.x + T.box.x + T.box.w, t: T.y + T.box.y, b: T.y + T.box.y + T.box.h };
        let len = 0, hid = 0; for (let i = 1; i <= N; i++) { const s = Math.hypot(ps[i].x - ps[i - 1].x, ps[i].y - ps[i - 1].y); len += s; if (inside(ps[i], tb, 2)) hid += s; }
        if (hid > 0 && len - hid < 50) out.push(`label ${name(T)} hides most of its link (${Math.round(len - hid)}px of a ${Math.round(len)}px arrow shows): move the objects about ${Math.ceil((60 - (len - hid)) / 10) * 10}px further apart (in a d.grid: a larger gap or rowGap), or shorten the label`); }
    }
    { // two links running along the same line read as one
      const ls = this.nodes.filter(n => n.at && !n.lane), N = 120, path = l => Array.from({ length: N + 1 }, (_, i) => l.at(i / N));
      const seg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, k = dx || dy ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1) : 0; return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy); };
      const ps = ls.map(path);
      ls.forEach((a, i) => ls.slice(i + 1).forEach((b, j) => { const pa = ps[i], pb = ps[i + 1 + j];
        let run = 0, best = 0;
        for (let k = 1; k <= N; k++) { const p = pa[k];
          let dmin = Infinity; for (let m = 0; m < N; m++) dmin = Math.min(dmin, seg(p, pb[m], pb[m + 1]));
          if (dmin < 9) { run += Math.hypot(p.x - pa[k - 1].x, p.y - pa[k - 1].y); best = Math.max(best, run); } else run = 0; }
        if (best > 30) out.push(`links ${name(a.from)} -> ${name(a.to)} and ${name(b.from)} -> ${name(b.to)} run along the same line for ${Math.round(best)}px and read as one: set bendAt or shift on one, or drop bend from one`);
      }));
    }
    for (const ln of this.nodes.filter(n => n.lifeline)) { const { x, top, bottom, of } = ln.lifeline, owner = [...of.el.querySelectorAll('text')].map(e => e.textContent.trim()).filter(Boolean)[0] || 'party';
      for (const z of zones) for (const [h, what] of z.zone.marks) if (x > h.l && x < h.r && top < h.b && bottom > h.t) out.push(`lifeline of "${owner}" crosses ${what}: use titleAt to put it between lifelines, or a shorter title`);
      for (const n of ns) { if (n === of || n.over === of || n.overLines?.has(of)) continue; const l = n.x + n.full.x, r = l + n.full.w, t = n.y + n.full.y, b = t + n.full.h;
        if (x > l + 4 && x < r - 4 && b > top && t < bottom) out.push(`object ${name(n)} sits on the lifeline of "${owner}": move it between the lifelines or narrow it`); }
    }
    for (const n of ns) { if (n.gateOf) continue; // anything half in, half out of a zone
      const r = { l: n.x + n.full.x, r: n.x + n.full.x + n.full.w, t: n.y + n.full.y, b: n.y + n.full.y + n.full.h };
      for (const z of zones) { const Z = z.zone, ox = Math.min(r.r, Z.r) - Math.max(r.l, Z.l), oy = Math.min(r.b, Z.b) - Math.max(r.t, Z.t);
        for (const [h, what] of Z.marks) if (Math.min(r.r, h.r) - Math.max(r.l, h.l) > 2 && Math.min(r.b, h.b) - Math.max(r.t, h.t) > 2) out.push(`${n.tagOf ? 'label' : 'object'} ${name(n)} covers ${what}: keep the top 60px of a zone clear`);
        if (ox > 6 && oy > 6 && (r.l < Z.l - 2 || r.r > Z.r + 2 || r.t < Z.t - 2 || r.b > Z.b + 2)) out.push(`${n.tagOf ? 'label' : 'object'} ${name(n)} sits on the edge of zone "${Z.title}": ${n.tagOf ? 'shorten it, widen the zone, or move it with labelAt, labelDx or labelDy' : 'move it fully inside or outside'}`); }
    }
    if (this.diagram) out.push(...this.balance(ns, zones), ...this.tidy(name, zones), ...this.seam(name), ...this.idle());
    const foot = this.nodes.find(n => n.footer);
    if (foot) { const top = foot.y + foot.full.y, low = Math.max(...this.nodes.filter(n => !n.chrome && !n.link && !n.child && (n.full.w || n.lifeline || n.zone)).map(n => n.lifeline ? n.lifeline.bottom : n.zone ? n.zone.b : n.y + n.full.y + n.full.h));
      if (low > top - 28 && low < top + 4) out.push(`the footer is only ${Math.max(0, Math.round(top - low))}px below the picture: set the height in size to about ${Math.ceil((this.H + 40 - (top - low)) / 10) * 10}, or use size: [${this.W}, 'fit']`); }
    return [...new Set(out)];
  }
  /* Near misses a reader sees at once: objects a few px out of line, boxes in a row of nearly one size, arrows too short to
     show a line, zones overlapping or past the edge, contents crowding one side of a zone. */
  tidy(name, zones) {
    const out = [], still = n => !n.tracks.dx && !n.tracks.dy, parts = this.nodes.filter(n => n.part && !n.child && still(n)), r = Math.round;
    parts.forEach((a, i) => parts.slice(i + 1).forEach(b => {
      const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y), apartV = dy > (a.full.h + b.full.h) / 2 - 10, apartH = dx > (a.full.w + b.full.w) / 2 - 10;
      const edge = (k, s) => Math.abs(a[k] + a.box[s] - b[k] - b.box[s]) < 1.5; // lined up by an edge instead: fine
      if (dx > 1.5 && dx <= 16 && apartV && !edge('x', 'x') && Math.abs(a.x + a.box.x + a.box.w - b.x - b.box.x - b.box.w) >= 1.5) out.push(`${name(b)} is ${r(dx)}px off the column of ${name(a)}: give them the same x (${r(a.x)})`);
      if (dy > 1.5 && dy <= 16 && apartH && !edge('y', 'y') && Math.abs(a.y + a.box.y + a.box.h - b.y - b.box.y - b.box.h) >= 1.5) out.push(`${name(b)} is ${r(dy)}px off the row of ${name(a)}: give them the same y (${r(a.y)})`);
    }));
    const boxes = parts.filter(n => n.peer), same = (k, v) => boxes.filter(n => Math.abs(n[k] - v) < 1), done = new Set();
    for (const b of boxes) for (const [k, line, dim] of [['y', 'row', 'w'], ['y', 'row', 'h'], ['x', 'column', 'w']]) {
      const g = same(k, b[k]), vs = [...new Set(g.map(n => r(n.peer[dim])))].sort((p, q) => p - q), key = k + r(b[k]) + dim;
      if (g.length < 2 || vs.length < 2 || vs[vs.length - 1] > vs[0] * 1.3 || done.has(key)) continue; done.add(key);
      out.push(`the boxes in the ${line} at ${k} ${r(b[k])} are ${vs.join(', ')} ${dim === 'w' ? 'wide' : 'tall'}: give them one ${dim === 'w' ? 'width' : 'height'} (d.grid sizes them for you)`);
    }
    for (const l of this.nodes.filter(n => n.at && n.pointed && !n.lane && n.from && n.to)) if (l.len < 50) out.push(`link ${name(l.from)} -> ${name(l.to)} is ${r(l.len)}px long, so it shows as an arrowhead and no line: move them about ${Math.ceil((80 - l.len) / 10) * 10}px further apart`);
    const W = this.W, H = this.H;
    zones.forEach((z, i) => { const Z = z.zone, t = `zone "${Z.title || 'untitled'}"`;
      const past = [['left', 40 - Z.l], ['right', Z.r - (W - 40)], ['top', 30 - Z.t], ['bottom', Z.b - (H - 20)]].filter(([, v]) => v > 1).map(([k, v]) => `${Math.ceil(v)}px past the ${k}`);
      if (past.length) out.push(`${t} is in the margin: ${past.join(' and ')} edge (margins: 40 at the sides, 30 top, 20 bottom)`);
      for (const y of zones.slice(i + 1)) { const Y = y.zone, ox = Math.min(Z.r, Y.r) - Math.max(Z.l, Y.l), oy = Math.min(Z.b, Y.b) - Math.max(Z.t, Y.t);
        const holds = (A, B) => A.l <= B.l && A.r >= B.r && A.t <= B.t && A.b >= B.b;
        if (ox > 0 && oy > 0 && !holds(Z, Y) && !holds(Y, Z)) out.push(`${t} and zone "${Y.title || 'untitled'}" overlap by ${r(Math.min(ox, oy))}px: move them apart, leaving 30px or more between them`); }
      if (z.lanesGroup) return;
      const top = Z.head ? Z.head.b : Z.t, inner = this.nodes.filter(n => !n.link && !n.child && !n.container && !n.chrome && !n.tagOf && n.full.w).map(n => ({ l: n.x + n.full.x, r: n.x + n.full.x + n.full.w, t: n.y + n.full.y, b: n.y + n.full.y + n.full.h }))
        .filter(q => (q.l + q.r) / 2 > Z.l && (q.l + q.r) / 2 < Z.r && (q.t + q.b) / 2 > top && (q.t + q.b) / 2 < Z.b && q.l >= Z.l - 2 && q.r <= Z.r + 2 && q.b <= Z.b + 2);
      if (!inner.length) return;
      const L = Math.min(...inner.map(q => q.l)) - Z.l, R = Z.r - Math.max(...inner.map(q => q.r)), B = Z.b - Math.max(...inner.map(q => q.b));
      const tight = [['left', L], ['right', R], ['bottom', B]].filter(([, v]) => v < 18);
      if (tight.length) out.push(`${t}: its contents are only ${tight.map(([k, v]) => `${r(Math.max(0, v))}px from its ${k} edge`).join(' and ')}: leave 30px (zone({ around: [...] }) fits a zone to its contents)`);
      else if (Math.abs(L - R) > 40 && Math.abs(L - R) <= 150) out.push(`${t}: its contents sit ${r(Math.abs(L - R) / 2)}px ${L < R ? 'left' : 'right'} of its centre (${r(L)}px free on the left, ${r(R)}px on the right): move them ${L < R ? 'right' : 'left'} by ${r(Math.abs(L - R) / 2)}, or fit the zone with zone({ around: [...] })`);
    });
    return out;
  }
  /* Where along a zone's top band a title would be clear of every link. */
  titleRoom(z) {
    const Z = z.zone, h = Z.head, tw = h.r - h.l, lo = Z.l + 18, hi = Z.r - 18, blocked = [];
    if (Z.solid) return 'route it elsewhere (bendAt, from/to), or move the zone';
    for (const l of this.nodes.filter(n => n.at)) for (let i = 0; i <= 160; i++) { const q = l.at(i / 160); if (q.y > h.t - 4 && q.y < h.b + 4 && q.x > lo && q.x < hi) blocked.push([q.x - 14, q.x + 14]); }
    blocked.sort((a, b) => a[0] - b[0]); let best = [0, 0], x = lo;
    for (const [a, b] of [...blocked, [hi, hi]]) { if (a - x > best[1] - best[0]) best = [x, a]; x = Math.max(x, b); }
    return best[1] - best[0] >= tw + 8 ? `set titleAt: ${Math.round((best[0] + best[1]) / 2)} (clear of every link), or route the link elsewhere (bendAt, from/to)`
      : `links cross the whole top of the zone, so no titleAt is clear: shorten the title to fit ${Math.max(0, Math.floor(best[1] - best[0] - 20))}px, or leave the zone untitled and put a d.label inside it`;
  }
  /* A loop restarts at t = 0: anything not back where it started by the end jumps. */
  seam(name) {
    const out = [], L = this.duration, st = (n, t) => { const c = n.custom ? n.custom(t) : '', p = /^p([\d.]+)/.exec(c);
      return { o: n.val('o', t, 1), dx: n.val('dx', t, 0), dy: n.val('dy', t, 0), s: n.val('s', t, 1), r: n.val('r', t, 0), p: n.pos ? n.pos.val('f', t, 0) : p ? +p[1] : 0 }; };
    for (const n of this.nodes) { if (n.cyc) continue; const a = st(n, 0), b = st(n, L);
      if (a.o < .02 && b.o < .02) continue; // hidden at both ends
      if (Math.abs(a.o - b.o) < .05 && Math.hypot(a.dx - b.dx, a.dy - b.dy) < 2 && Math.abs(a.s - b.s) < .03 && Math.abs(a.r - b.r) < 2 && Math.abs(a.p - b.p) < .02) continue;
      if (n.pos) { out.push(`a dot on link ${name(n.on.from)} -> ${name(n.on.to)} runs from ${n.start}s to ${+n.end.toFixed(2)}s, past the ${L}s loop, so it jumps when the GIF restarts: start it by ${+(L - (n.end - n.start) - .15).toFixed(2)}s, shorten dur, or set loop longer`); continue; }
      const what = n.at ? `link ${name(n.from)} -> ${name(n.to)}` : n.tagOf ? `label ${name(n)}` : name(n);
      out.push(`${what} looks different at the end of the loop than at the start, so it jumps when the GIF restarts: in a diagram use only pulse, send, cycle and sequence, and keep the last one inside the loop`); }
    return [...new Set(out)];
  }
  /* The longest stretch with nothing moving, counted across the restart: a GIF that sits still looks frozen. */
  idle() {
    const L = this.duration, dt = .1, steps = Math.round(L / dt);
    if (this.nodes.some(n => n.cyc)) return []; // constant traffic never stops
    const busy = t => this.nodes.some(n => (n.pos && n.val('o', t, 0) > .02 && t >= n.start && t <= n.end) || Object.entries(n.tracks).some(([k, ks]) => k !== 'f' && ks.some(c => c.dur > 0 && t >= c.t && t < c.t + c.dur)));
    const still = Array.from({ length: steps }, (_, i) => !busy(i * dt)); if (still.every(Boolean)) return [];
    let best = 0, run = 0; for (let i = 0; i < 2 * steps; i++) { run = still[i % steps] ? run + 1 : 0; best = Math.max(best, Math.min(run, steps)); }
    const gap = best * dt; if (gap <= Math.max(2.5, L * .3)) return [];
    return [`nothing moves for ${gap.toFixed(1)}s of the ${L}s loop, so the GIF looks frozen: set loop to about ${Math.max(3, Math.ceil(L - gap + 1.2))}, or spread the motion across the loop`];
  }
  /* Empty halves: a zone whose contents use a small part of it, or a picture that sits off to one side. */
  balance(ns, zones) {
    const out = [], R = n => ({ l: n.x + n.full.x, r: n.x + n.full.x + n.full.w, t: n.y + n.full.y, b: n.y + n.full.y + n.full.h });
    const pts = l => Array.from({ length: 21 }, (_, i) => l.at(i / 20)), links = this.nodes.filter(n => n.at && n.from && n.from.x != null);
    const extent = (rs, ps) => { const xs = [...rs.flatMap(r => [r.l, r.r]), ...ps.map(p => p.x)], ys = [...rs.flatMap(r => [r.t, r.b]), ...ps.map(p => p.y)]; return xs.length && { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) }; };
    const r10 = v => Math.round(v / 10) * 10;
    for (const z of zones) { if (z.lanesGroup || z.band) continue; const Z = z.zone, top = Z.head ? Z.head.b : Z.t, mid = r => (r.l + r.r) / 2 > Z.l && (r.l + r.r) / 2 < Z.r && (r.t + r.b) / 2 > Z.t && (r.t + r.b) / 2 < Z.b;
      const inner = [...ns.map(R), ...zones.filter(o => o !== z).map(o => o.zone)].filter(r => mid(r) && !(r.l <= Z.l && r.r >= Z.r && r.t <= Z.t && r.b >= Z.b));
      const lp = links.flatMap(pts).filter(p => p.x > Z.l && p.x < Z.r && p.y > top && p.y < Z.b), c = extent(inner, lp), title = `zone "${Z.title || 'untitled'}"`;
      if (!c) { out.push(`${title} has nothing inside it: put its objects in it, or remove it`); continue; }
      const w = Z.r - Z.l, h = Z.b - top, cw = c.r - c.l, ch = c.b - Math.max(c.t, top), left = c.l - Z.l, right = Z.r - c.r, below = Z.b - c.b;
      const fitW = r10(cw + 100), fitH = r10(Z.b - Z.t - h + ch + 70);
      if (cw < w * .5 && w - fitW > 160) out.push(`${title} is ${Math.round(w)}px wide but its contents use ${Math.round(cw)}px: narrow it to about ${fitW}, or spread its objects across it`);
      else if (Math.abs(left - right) > 150) out.push(`${title}: its contents sit ${Math.round(Math.abs(left - right) / 2)}px ${left < right ? 'left' : 'right'} of its centre, leaving the ${left < right ? 'right' : 'left'} side empty: move them, or narrow the zone on that side`);
      if (ch < h * .5 && Z.b - Z.t - fitH > 160) out.push(`${title} is ${Math.round(Z.b - Z.t)}px tall but its contents use ${Math.round(ch)}px: make it about ${fitH} tall, or spread its objects down it`);
      else if (below > 180 && below > h * .3) out.push(`${title} has ${Math.round(below)}px of empty space at the bottom: make it about ${r10(Z.b - Z.t - below + 50)} tall`);
    }
    const c = extent([...ns.filter(n => !n.chrome).map(R), ...zones.map(z => z.zone)], links.flatMap(pts));
    if (c) { const left = c.l, right = this.W - c.r;
      if (Math.abs(left - right) > 120) out.push(`the picture sits ${Math.round(Math.abs(left - right) / 2)}px ${left < right ? 'left' : 'right'} of centre (${Math.round(left)}px free on the left, ${Math.round(right)}px on the right): shift everything ${left < right ? 'right' : 'left'} by about ${r10(Math.abs(left - right) / 2)}`);
      else if (Math.min(left, right) > 200) out.push(`${Math.round(Math.min(left, right))}px of empty canvas at each side: spread the objects out, or set the width in size to about ${r10(Math.max(c.r - c.l + 160, ...this.nodes.filter(n => n.chrome).map(n => n.full.w + 180)))}`); }
    return out;
  }
}

const defs = [];
window.Kit = { theme, text, rect, measure, esc, W, H, isDark, onColor, scene: (opts, build) => defs.push([opts, build]), defs,
  /* one looping picture. opts: {title, subtitle, footer, size:[w,h], loop: seconds} */
  diagram: (opts, build) => defs.push([{ size: [1200, 'fit'], ...opts, duration: opts.loop || 4, diagram: true }, build]),
  async load() {
    await Promise.all(['500 20px ', '600 20px ', '700 20px ', '800 20px '].flatMap(w => [theme.sans, theme.mono].map(f => document.fonts.load(w + f.split(',')[0]))));
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.appendChild(host); // paths need a document to be measured
    return defs.map(([o, b]) => { const s = new Scene(o); host.appendChild(s.svg); b(s); s.settle(); s.renderAt(0); return s; });
  } };
})();
