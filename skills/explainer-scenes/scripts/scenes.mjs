#!/usr/bin/env node
// node scenes.mjs new my-diagram.js [--kind flow|matrix|tiers|lanes]   copies a small working starter
// node scenes.mjs <check|still|gif|html|svg|sheet|mp4> scenes.js [-o out] [--scene N] [--t SECONDS] [--fps N] [--width 1200] [--audio voice.mp3]
// node scenes.mjs doctor              says what is installed and what is missing
// A theme (accent, logo, footer...) comes from --theme file.json, else SCENES_THEME, else scenes-theme.json beside the scene file.
// --theme or SCENES_THEME can also name a built-in colour preset (assets/themes/*.json), and a theme file can start from one with "preset".
// Needs Node 22+, Chrome, Chromium or Edge (set CHROME if it isn't found), and ffmpeg for gif and mp4 (set FFMPEG). No npm install.
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync, renameSync, statSync, readdirSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname, basename, resolve, delimiter } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PRESETS = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'themes');
const presetNames = () => { try { return readdirSync(PRESETS).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort(); } catch { return []; } };
const USAGE = `usage: scenes.mjs new file.js [--kind ${['flow', 'matrix', 'tiers', 'lanes'].join('|')}]
       scenes.mjs <check|still|gif|html|svg|sheet|mp4> file.js [-o out] [--scene N] [--t S] [--fps N] [--width PX] [--audio file] [--theme file.json] [--json]
       scenes.mjs doctor | --version
theme: --theme file.json, else SCENES_THEME, else scenes-theme.json beside the scene file
colour presets: --theme <name> or "preset": "<name>" in a theme file. Names: ${presetNames().join(' ')}`;
const NODE_OK = +process.versions.node.split('.')[0] >= 22;
const VERSION = (() => { try { return /^\s*version:\s*"?([\w.-]+)"?\s*$/m.exec(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'SKILL.md'), 'utf8').split(/^---\s*$/m)[1] || '')[1]; } catch { return null; } })() || 'unknown';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const env = process.env, win = process.platform === 'win32';
function findChrome() {
  if (env.CHROME) return existsSync(env.CHROME) ? env.CHROME : null;
  const onPath = (env.PATH || '').split(delimiter).filter(Boolean).flatMap(d =>
    ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'microsoft-edge', 'microsoft-edge-stable', 'msedge'].map(n => join(d, win ? n + '.exe' : n)));
  const mac = ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Chromium.app/Contents/MacOS/Chromium', 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'Brave Browser.app/Contents/MacOS/Brave Browser']
    .flatMap(a => ['/Applications', join(homedir(), 'Applications')].map(d => join(d, a)));
  const winApps = [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean)
    .flatMap(d => [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]);
  const cached = [env.PLAYWRIGHT_BROWSERS_PATH, join(homedir(), '.cache/ms-playwright'), join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), 'AppData/Local/ms-playwright'), join(homedir(), '.cache/puppeteer/chrome')].filter(d => d && existsSync(d))
    .flatMap(d => readdirSync(d).flatMap(v => ['chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-win/chrome.exe', 'chrome-win64/chrome.exe', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'].map(f => join(d, v, f))));
  return ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', ...onPath, ...mac, ...winApps, ...cached].find(p => existsSync(p)) || null;
}
const BLOCKED = 'The browser was found but could not start. An agent sandbox usually causes this (on macOS, Codex\'s workspace-write sandbox always blocks Chrome). Run scenes.mjs outside the sandbox: request escalation or approval for this command, or ask the user to run it. Do not build a replacement renderer: fonts, measurements and check results would differ.';
function browserStarts(chrome) { // a real launch: finding the binary is not enough inside a sandbox
  const dir = mkdtempSync(join(tmpdir(), 'scenes-doctor-'));
  try { return execFileSync(chrome, ['--headless=new', `--user-data-dir=${dir}`, '--disable-gpu', '--no-first-run', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--dump-dom', 'data:text/html,<p>scenes-ok</p>'], { stdio: 'pipe', timeout: 30000 }).toString().includes('scenes-ok'); }
  catch (e) { return String(e.stdout || '').includes('scenes-ok'); } // it rendered the page, then failed to shut down cleanly: it works finally { try { rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch {} }
}
const ffmpegVersion = () => { try { return execFileSync(FFMPEG, ['-version'], { stdio: 'pipe' }).toString().split('\n')[0]; } catch { return null; } };

const [cmd, src, ...rest] = process.argv.slice(2);
for (let i = 0; i < rest.length; i++) if (rest[i] === '--out') rest[i] = '-o'; // a common guess
const opt = (k, d) => { const i = rest.indexOf(k); return i < 0 ? d : rest[i + 1]; };
const OPTS = ['-o', '--scene', '--t', '--fps', '--width', '--audio', '--theme'], FLAGS = ['--json'];
if (['--version', '-v', 'version'].includes(cmd)) { console.log(VERSION); process.exit(0); }
if (cmd === 'doctor') {
  console.log(`explainer-scenes ${VERSION}`);
  const found = findChrome(), runs = found && browserStarts(found), chrome = found && runs, ff = ffmpegVersion();
  console.log(`node    ${NODE_OK ? 'ok' : 'TOO OLD, need 22+'}  ${process.version}`);
  console.log(`browser ${chrome ? 'ok      ' + found : found ? 'BLOCKED  ' + found + '\n        ' + BLOCKED : env.CHROME ? 'MISSING  CHROME=' + env.CHROME + ' does not exist' : 'MISSING  install Chrome, Chromium or Edge, or set CHROME=/path/to/browser'}`);
  console.log(`ffmpeg  ${ff ? 'ok      ' + ff : 'MISSING  needed for gif and mp4 only; install ffmpeg or set FFMPEG=/path/to/ffmpeg'}`);
  console.log(chrome && NODE_OK ? (ff ? 'ready: every command works' : 'ready for check, still, svg, html and sheet') : 'not ready: only new and html work');
  process.exit(chrome && NODE_OK ? 0 : 1);
}
if (['-h', '--help', 'help'].includes(cmd)) { console.log(USAGE); process.exit(0); }
if (!NODE_OK) { console.error(`Node ${process.version} is too old: scenes.mjs needs Node 22 or newer`); process.exit(2); }
if (cmd === 'new' && src) {
  if (existsSync(src)) { console.error(`${src} already exists`); process.exit(2); }
  const assets = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets'), kinds = readdirSync(join(assets, 'starters')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)).sort();
  const kind = opt('--kind'); if (rest.length && (rest[0] !== '--kind' || !kind || rest.length > 2)) { console.error(`new takes only --kind: ${kinds.join(', ')}`); process.exit(2); }
  if (kind && !kinds.includes(kind)) { console.error(`no starter "${kind}": ${kinds.join(', ')}`); process.exit(2); }
  writeFileSync(src, readFileSync(kind ? join(assets, 'starters', kind + '.js') : join(assets, 'starter.js'))); console.log(src); process.exit(0);
}
if (!['gif', 'html', 'check', 'still', 'sheet', 'svg', 'mp4'].includes(cmd) || !src) { console.error(USAGE); process.exit(2); }
for (let i = 0; i < rest.length; i++) { // a misspelt option would otherwise be ignored without a word
  if (OPTS.includes(rest[i])) { if (rest[i + 1] == null) { console.error(`${rest[i]} needs a value`); process.exit(2); } i++; }
  else if (!FLAGS.includes(rest[i])) { console.error(`unknown option "${rest[i]}". Options: ${[...OPTS, ...FLAGS].join(' ')}`); process.exit(2); }
}
if (!existsSync(src)) { console.error(`${src} not found`); process.exit(2); }
try { execFileSync(process.execPath, ['--check', src], { stdio: 'pipe' }); } catch (e) { // syntax errors: file:line, the code, and the message
  const [where, ...more] = String(e.stderr).trim().split('\n\n'); console.error(where + '\n' + (more.find(b => /Error/.test(b)) || '').split('\n')[0]); process.exit(1);
}
const assets = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const THEME_KEYS = ['preset', 'accent', 'ink', 'muted', 'line', 'card', 'bg', 'soft', 'road', 'navy', 'ok', 'okBg', 'warn', 'warnBg', 'bad', 'badBg', 'info', 'infoBg', 'chapters', 'sans', 'mono', 'logo', 'brand', 'footer'];
function loadTheme() { // JSON with Kit.theme keys, plus logo (an SVG file, relative to the theme) and footer
  const beside = join(dirname(resolve(src)), 'scenes-theme.json');
  const [from, file] = opt('--theme') ? ['--theme', opt('--theme')] : env.SCENES_THEME ? ['SCENES_THEME', env.SCENES_THEME] : existsSync(beside) ? ['beside the scene file', beside] : [];
  if (!file) return null;
  const fail = m => { console.error(`theme ${file} (${from}): ${m}`); process.exit(2); }, path = resolve(file);
  const named = !/[\\/]|\.json$/i.test(file) && !existsSync(path); // a bare word is a preset name
  let t;
  if (named) t = { preset: file };
  else {
    if (!existsSync(path)) fail('not found');
    try { t = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { fail(`not valid JSON: ${e.message}`); }
  }
  if (!t || typeof t !== 'object' || Array.isArray(t)) fail('must be a JSON object');
  const preset = t.preset;
  if (preset != null) { // the preset's colours first, then this file's own keys on top
    if (typeof preset !== 'string' || !presetNames().includes(preset)) fail(`no colour preset "${preset}". Presets: ${presetNames().join(', ')}${named ? '. A theme file needs a path or a .json name' : ''}`);
    const { preset: _, ...own } = t; t = { ...JSON.parse(readFileSync(join(PRESETS, preset + '.json'), 'utf8')), ...own };
  }
  const bad = Object.keys(t).filter(k => !THEME_KEYS.includes(k)); if (bad.length) fail(`unknown key ${bad.join(', ')}. Keys: ${THEME_KEYS.join(' ')}`);
  for (const [k, v] of Object.entries(t)) if (k === 'chapters' ? !Array.isArray(v) || v.some(c => typeof c !== 'string') : typeof v !== 'string') fail(`${k} must be ${k === 'chapters' ? 'a list of colours' : 'a string'}`);
  if (t.logo) {
    const lp = resolve(dirname(path), t.logo); if (!existsSync(lp)) fail(`logo ${t.logo} not found (looked for ${lp})`);
    const svg = readFileSync(lp, 'utf8').replace(/<\?xml[^>]*\?>|<!DOCTYPE[^>]*>|<!--[\s\S]*?-->/gi, '').trim();
    if (!/^<svg[\s>]/i.test(svg)) fail(`logo ${t.logo} must be an SVG file`);
    t.brand = svg.replace(/^<svg\b([^>]*)>/i, (m, a) => { // draw it in the 84x84 logo box, keeping its proportions
      const n = k => (a.match(new RegExp(`\\s${k}="([\\d.]+)(px)?"`)) || [])[1], box = /viewBox=/i.test(a) ? '' : n('width') && n('height') ? ` viewBox="0 0 ${n('width')} ${n('height')}"` : '';
      if (!box && !/viewBox=/i.test(a)) fail(`logo ${t.logo} needs a viewBox, or width and height in plain numbers`);
      return `<svg${a.replace(/\s(width|height|x|y)="[^"]*"/g, '')}${box} x="0" y="0" width="84" height="84">`;
    });
    delete t.logo;
  }
  console.error(`theme: ${named ? `preset ${preset}` : file + (preset ? ` (preset ${preset})` : '')}${from === '--theme' ? '' : ` (${from})`}`);
  return t;
}
const THEME = ['check', 'still', 'gif', 'html', 'svg', 'sheet', 'mp4'].includes(cmd) ? loadTheme() : null;
const ext = { gif: 'gif', html: 'html', still: 'png', sheet: 'png', svg: 'svg', mp4: 'mp4' }[cmd];
const out = resolve(opt('-o', `${basename(src).replace(/\.js$/, '')}.${ext}`));
const fps = +opt('--fps', cmd === 'gif' ? 20 : 30), only = opt('--scene');

const font = (family, file) => `@font-face{font-family:'${family}';font-weight:200 800;src:url(data:font/woff2;base64,${readFileSync(join(assets, 'fonts', file)).toString('base64')}) format('woff2')}`;
const inline = s => s.replace(/<\/script/gi, '<\\/script');
let userLine = 0, userEnd = 0; // line of the page where the user's file starts, to report errors as file:line
const page = () => { const html = readFileSync(join(assets, 'player.html'), 'utf8')
  .replace('/*FONTS*/', () => font('Plus Jakarta Sans Variable', 'plus-jakarta-sans-latin-wght-normal.woff2') + font('JetBrains Mono Variable', 'jetbrains-mono-latin-wght-normal.woff2'))
  .replace('/*KIT*/', () => inline(readFileSync(join(assets, 'kit.js'), 'utf8')))
  .replace('/*ART*/', () => inline(readFileSync(join(assets, 'art.js'), 'utf8') + (THEME ? `\nObject.assign(Kit.theme, ${JSON.stringify(THEME)});` : '')))
  ; userLine = html.slice(0, html.indexOf('/*SCENES*/')).split('\n').length; const code = readFileSync(src, 'utf8'); userEnd = userLine + code.split('\n').length; return html.replace('/*SCENES*/', () => inline(code)); };
const where = msg => { // first stack frame inside the user's file, as file:line:col
  const hit = [...msg.matchAll(/p\.html:(\d+):(\d+)/g)].find(m => +m[1] >= userLine && +m[1] < userEnd);
  return hit ? ` (${src}:${+hit[1] - userLine + 1}:${hit[2]})` : '';
};

if (cmd === 'html') { writeFileSync(out, page()); console.log(out); process.exit(0); }

const chromePath = findChrome();
if (!chromePath) { console.error(env.CHROME ? `CHROME=${env.CHROME} does not exist` : 'No Chrome, Chromium or Edge found. Install one, or set CHROME=/path/to/browser. Run "scenes.mjs doctor" to see what is missing.'); process.exit(1); }
if (['gif', 'mp4'].includes(cmd) && !ffmpegVersion()) { console.error(`${cmd} export needs ffmpeg, which was not found. Install it, or set FFMPEG=/path/to/ffmpeg. still, svg and html work without it.`); process.exit(1); }
const tmp = mkdtempSync(join(tmpdir(), 'scenes-')); writeFileSync(join(tmp, 'p.html'), page());

const tabs = [], procs = [];
async function open() {
  const dir = mkdtempSync(join(tmp, 'c-'));
  const flags = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--hide-scrollbars', '--window-size=1920,1080', '--force-device-scale-factor=1', '--disable-gpu', '--no-first-run'];
  if (process.getuid?.() === 0) flags.push('--no-sandbox'); // Chrome refuses to start as root otherwise
  const proc = spawn(chromePath, [...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] }); procs.push(proc);
  const ws = await new Promise((ok, no) => { let b = ''; proc.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); proc.on('exit', (code, sig) => no(new Error(`browser exited before it was ready (${sig || 'code ' + code}). ${b.trim() ? 'Its last output: ' + b.trim().slice(-300) + ' ' : ''}${BLOCKED} Run "scenes.mjs doctor" to confirm.`))); });
  const port = new URL(ws).port, tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const sock = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => sock.onopen = r);
  let id = 0; const wait = new Map();
  sock.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } };
  const send = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, [ok, no]); sock.send(JSON.stringify({ id, method, params })); });
  const run = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(join(tmp, 'p.html')).href + '#film' });
  for (let i = 0; !(await run('!!window.ready').catch(() => false)); i++) { if (i > 100) throw new Error('page did not load'); await new Promise(r => setTimeout(r, 100)); }
  await run('ready');
  const shot = async (format = 'png', h, w = 1920) => Buffer.from((await send('Page.captureScreenshot', { format, ...(h ? { captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } } : {}), ...(format === 'jpeg' ? { quality: 92 } : {}) })).data, 'base64');
  return { run, shot, close: () => { sock.close(); } };
}

try {
  const b = await open(); tabs.push(b);
  const info = await b.run('scenes.map(s=>({title:s.title,duration:s.duration,cues:s.cues,W:s.W,H:s.H,diagram:s.diagram}))');
  const picks = only ? [+only - 1] : info.map((_, i) => i);
  if (picks.some(i => !info[i])) throw new Error(`--scene must be 1 to ${info.length}`);
  if (cmd === 'check') {
    let n = 0; const report = [];
    for (const i of picks) { const w = await b.run(`scenes[${i}].check()`); n += w.length; report.push({ scene: i + 1, title: info[i].title, seconds: info[i].duration, problems: w }); if (!rest.includes('--json')) console.log(`${i + 1}. ${info[i].title} (${info[i].duration}s): ${w.length ? '' : 'ok'}`); w.forEach(x => rest.includes('--json') || console.log('   ' + x)); }
    if (rest.includes('--json')) console.log(JSON.stringify(report, null, 1));
    if (n && !rest.includes('--json')) console.log(`${n} problem${n > 1 ? 's' : ''}: fix each one and run check again (exit code 1)`);
    process.exitCode = n ? 1 : 0;
  } else if (cmd === 'still') {
    const i = picks[0]; await b.run(`show(${i},${opt('--t', info[i].diagram ? 0 : info[i].duration)})`); writeFileSync(out, await b.shot('png', info[i].H, info[i].W)); console.log(out);
  } else if (cmd === 'svg') {
    const i = picks[0]; await b.run(`show(${i},${opt('--t', info[i].diagram ? 0 : info[i].duration)})`); writeFileSync(out, await b.run('exportSvg()')); console.log(out);
  } else if (cmd === 'gif') { // frame 1 is the complete picture, for mail apps that don't animate
    const i = picks[0], { W, H, duration } = info[i], n = Math.round(duration * fps), w = +opt('--width', W), t0 = Date.now();
    if (picks.length > 1) console.log(`file has ${picks.length} pictures, exporting 1. Use --scene N for another`);
    const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-', '-filter_complex', `${w === W ? '' : `scale=${w}:-1:flags=lanczos,`}split[a][b];[a]palettegen=max_colors=256:stats_mode=full:reserve_transparent=1[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, '-loop', '0', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, no) => ff.on('exit', c => c ? no(new Error('ffmpeg exited ' + c)) : ok()));
    for (let f = 0; f < n; f++) { await b.run(`show(${i},${f / fps})`); if (!ff.stdin.write(await b.shot('png', H, W))) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await done; console.log(`${out} ${w}px wide, ${duration}s loop, ${(statSync(out).size / 1048576).toFixed(2)} MB, ${((Date.now() - t0) / 1000).toFixed(0)}s to render`);
  } else if (cmd === 'sheet') { // one picture: six moments in a 3x2 grid; several: a row each, five moments across
    await b.run(`sheet(${JSON.stringify(picks)})`); const h = await b.run('document.querySelector(".sheet").offsetHeight');
    writeFileSync(out, await b.shot('png', h)); console.log(`${out} (${picks.length} scenes)`);
  } else {
    if (new Set(picks.map(i => info[i].W + 'x' + info[i].H)).size > 1) throw new Error('pictures differ in size: render one at a time with --scene N');
    const work = []; let start = 0; const t0 = Date.now();
    for (const i of picks) work.push({ i, n: Math.round(info[i].duration * fps), file: join(tmp, `s${i}.mp4`) });
    const order = [...work].sort((a, z) => z.n - a.n);
    if (work.length > 1) tabs.push(await open());
    let drawn = 0, total = 0;
    await Promise.all(tabs.map(async tab => {
      for (let w; (w = order.shift());) {
        const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-color_range', 'tv', w.file], { stdio: ['pipe', 'inherit', 'inherit'] });
        const done = new Promise((ok, no) => ff.on('exit', c => c ? no(new Error('ffmpeg exited ' + c)) : ok()));
        let last, jpg;
        for (let f = 0; f < w.n; f++) { // frames where nothing moved reuse the previous picture
          const sig = await tab.run(`show(${w.i},${f / fps})`); total++;
          if (sig !== last) { jpg = await tab.shot('jpeg', info[w.i].H, info[w.i].W); last = sig; drawn++; }
          if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once('drain', r));
        }
        ff.stdin.end(); await done;
      }
    }));
    writeFileSync(join(tmp, 'list.txt'), work.map(w => `file '${w.file.replace(/\\/g, '/')}'`).join('\n'));
    const audio = opt('--audio'), part = out.replace(/\.mp4$/, '') + '.part.mp4';
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(tmp, 'list.txt'), ...(audio ? ['-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k'] : []), '-c:v', 'copy', '-movflags', '+faststart', part], { stdio: 'inherit' });
    renameSync(part, out);
    const stamp = x => new Date(Math.round(x * 1000)).toISOString().slice(11, 23).replace('.', ','), srt = [];
    for (const w of work) { const { cues, duration } = info[w.i]; cues.forEach((c, k) => srt.push(`${srt.length + 1}\n${stamp(start + c.t)} --> ${stamp(start + (cues[k + 1]?.t ?? duration))}\n${c.say}\n`)); start += w.n / fps; }
    if (srt.length) writeFileSync(out.replace(/\.mp4$/, '.srt'), srt.join('\n'));
    console.log(`${out} ${start.toFixed(1)}s, ${drawn}/${total} frames drawn, ${((Date.now() - t0) / 1000).toFixed(0)}s to render`);
  }
} catch (e) { console.error(e.message.split('\n    at ')[0].replace(/ at p\.html:\d+:\d+/g, '') + where(e.message)); process.exitCode = 1; }
finally { tabs.forEach(t => t.close()); procs.forEach(p => { p.removeAllListeners('exit'); p.kill(); }); await new Promise(r => setTimeout(r, 300)); try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} }
process.exit(); // a failed load can leave a socket open
