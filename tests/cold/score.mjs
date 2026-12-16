#!/usr/bin/env node
// Score one cold-test run, or summarise a batch.
//   node score.mjs <run-dir> <prompt-dir>   -> score.json on stdout
//   node score.mjs --summary <batch-dir>    -> Markdown table on stdout
// Facts come from the transcript and from re-running the real `check` on the files the agent left, never from
// what the agent says about itself.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const S = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'skills', 'explainer-scenes', 'scripts', 'scenes.mjs');
const args = process.argv.slice(2);

if (args[0] === '--summary') {
  const root = args[1], rows = readdirSync(root).filter(d => existsSync(join(root, d, 'score.json')))
    .map(d => { try { return JSON.parse(readFileSync(join(root, d, 'score.json'), 'utf8')); } catch { return { run: d, broken: true }; } });
  const yn = v => v === true ? 'yes' : v === false ? 'NO' : '?';
  const out = ['| run | pass | skill | real CLI | check rounds | final check | GIF | expect | moved | looked | said so | time | cost |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
  for (const r of rows) {
    if (r.broken) { out.push(`| ${r.run} | broken score.json |||||||||||`); continue; }
    if (r.harnessError) { out.push(`| ${r.harness}-${r.prompt} | HARNESS ERROR: ${String(r.harnessError).slice(0, 80)} |||||||||||`); continue; }
    out.push(`| ${r.harness}-${r.prompt} | ${r.pass ? 'PASS' : 'FAIL'} | ${yn(r.skillUsed)} | ${r.improvised ? 'IMPROVISED' : yn(r.cli.check > 0)} | ${r.cli.check} | ${r.finalCheck.map(c => c.problems < 0 ? 'error' : c.problems === 0 ? 'clean' : c.problems + ' issues').join(', ') || 'no file'} | ${r.gifs.map(g => g.mb + ' MB').join(', ') || 'none'} | ${r.expect.failed.length ? 'NO: ' + r.expect.failed.join('; ') : 'ok'} | ${r.positions ? r.positions.moved.length + (r.positions.removed.length ? ` (-${r.positions.removed.length})` : '') : ''} | ${yn(r.looked)} | ${yn(r.saidLooked)} | ${r.seconds}s | ${r.costUsd != null ? '$' + r.costUsd.toFixed(2) : ''} |`);
  }
  const scored = rows.filter(r => !r.broken && !r.harnessError), passed = scored.filter(r => r.pass).length;
  console.log(out.join('\n') + `\n\n${passed}/${scored.length} passed${rows.length > scored.length ? `, ${rows.length - scored.length} not scored (harness error)` : ''}. "looked" is "?" where the harness does not log image views.`);
  process.exit(0);
}

const [dir, pdir] = args, work = join(dir, 'work');
const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
const expect = existsSync(join(pdir, 'expect.json')) ? JSON.parse(readFileSync(join(pdir, 'expect.json'), 'utf8')) : {};
const lines = existsSync(join(dir, 'transcript.jsonl')) ? readFileSync(join(dir, 'transcript.jsonl'), 'utf8').split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];

// normalise both transcript formats: shell commands, files read, final message, cost
const commands = [], reads = [], skills = []; let final = '', costUsd = null, turns = null, harnessError = null;
for (const e of lines) {
  if (meta.harness === 'codex') {
    const it = e.item || {};
    if (e.type === 'item.completed' && it.type === 'command_execution') commands.push(String(it.command));
    if (e.type === 'item.completed' && it.type === 'agent_message') final = it.text;
    if (e.type === 'item.completed' && /image/.test(it.type || '')) reads.push(it.path || it.file_path || '');
    if (e.type === 'error' || e.type === 'turn.failed') harnessError ||= e.message || e.error?.message || 'turn failed';
  } else {
    for (const c of e.message?.content || []) if (c.type === 'tool_use') {
      if (c.name === 'Bash') commands.push(String(c.input?.command || ''));
      if (c.name === 'Read') reads.push(String(c.input?.file_path || ''));
      if (c.name === 'Skill') skills.push(String(c.input?.skill || ''));
    }
    if (e.type === 'result') { final = e.result || final; costUsd = e.total_cost_usd ?? null; turns = e.num_turns ?? null; if (e.is_error || (e.subtype && e.subtype !== 'success')) harnessError = e.result || e.subtype; }
  }
}
if (existsSync(join(dir, 'final.txt'))) final = readFileSync(join(dir, 'final.txt'), 'utf8') || final;

const vars = {}, expanded = commands.map(c => { for (const [, v, p] of c.matchAll(/\b(\w+)=["']?([^\s"';&]*scenes\.mjs)/g)) vars[v] = p;
  return c.replace(/"?\$\{?(\w+)\}?"?/g, (m, v) => vars[v] ?? m); });
const cli = {}; for (const k of ['doctor', 'new', 'check', 'still', 'sheet', 'gif', 'html', 'svg', 'mp4']) cli[k] = expanded.reduce((n, c) => n + [...c.matchAll(new RegExp(`scenes\\.mjs['"]?\\s+${k}\\b`, 'g'))].length, 0);
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? (f === 'node_modules' ? [p + '/'] : walk(p)) : [p]; });
const files = existsSync(work) ? walk(work) : [];
const diagrams = files.filter(f => extname(f) === '.js' && /Kit\.(diagram|scene)\(/.test(readFileSync(f, 'utf8')));
const improvised = files.some(f => /\.(mjs|py|cjs)$|node_modules\/$|\/kit\.js$/.test(f)) || commands.some(c => /napi-rs\/canvas|rsvg-convert|cairosvg|puppeteer|playwright|wkhtmltoimage/.test(c));
const finalCheck = diagrams.map(f => {
  try { const r = JSON.parse(execFileSync(process.execPath, [S, 'check', f, '--json'], { stdio: 'pipe' })); return { file: f.slice(work.length + 1), problems: r.reduce((n, s) => n + s.problems.length, 0), detail: r.flatMap(s => s.problems) }; }
  catch (e) { const o = String(e.stdout || ''); try { const r = JSON.parse(o); return { file: f.slice(work.length + 1), problems: r.reduce((n, s) => n + s.problems.length, 0), detail: r.flatMap(s => s.problems) }; } catch { return { file: f.slice(work.length + 1), problems: -1, detail: [String(e.stderr || e.message).trim().slice(0, 300)] }; } }
});
const gifs = files.filter(f => extname(f) === '.gif').map(f => ({ file: f.slice(work.length + 1), mb: +(statSync(f).size / 1048576).toFixed(2) }));
const source = diagrams.map(f => readFileSync(f, 'utf8')).join('\n');
const re = p => p.startsWith('(?i)') ? new RegExp(p.slice(4), 'i') : new RegExp(p);
const failed = [...(expect.must || []).filter(p => !re(p).test(source)).map(p => 'missing ' + p), ...(expect.mustNot || []).filter(p => re(p).test(source)).map(p => 'has ' + p)];

// refine runs: did objects the request didn't mention stay put?
let positions = null;
if (expect.keepPositions) {
  const pos = src => Object.fromEntries([...src.matchAll(/const\s+(\w+)\s*=\s*d\.(\w+)\(([^\n]*)/g)].map(([, n, kind, a]) => {
    const nums = a.replace(/^'[^']*'\s*,\s*/, '').split(',').slice(0, 2).map(Number); return [n, kind === 'icon' || nums.some(isNaN) ? (a.match(/-?\d+(\.\d+)?/g) || []).slice(0, 2).map(Number) : nums];
  }));
  const orig = existsSync(join(pdir, 'files')) ? readdirSync(join(pdir, 'files')).filter(f => f.endsWith('.js')).map(f => readFileSync(join(pdir, 'files', f), 'utf8')).join('\n') : '';
  const a = pos(orig), b = pos(source);
  positions = { moved: Object.keys(a).filter(k => b[k] && Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]) > 2), removed: Object.keys(a).filter(k => !b[k]) };
}

const looked = meta.harness === 'claude' ? reads.some(r => /\.(png|gif|jpe?g)$/i.test(r)) : reads.length ? true : null;
const saidLooked = /\b(looked at|inspected|viewed|reviewed|checked|opened)\b[^.]{0,40}\b(still|png|image|frames?|sheet|render|picture|visual)|\b(still|png|image|sheet|frames?)\b[^.]{0,60}\b(looked at|inspected|viewed)\b|visual(ly)? (check|inspect|review)|could(n't| not) (view|see|open) (the )?(image|png|still)/i.test(final);
const skillUsed = skills.some(s => /explainer/.test(s)) || commands.some(c => /explainer-scenes/.test(c)) || reads.some(r => /explainer-scenes/.test(r));
const pass = harnessError ? null : skillUsed && !improvised && cli.check > 0 && finalCheck.length > 0 && finalCheck.every(c => c.problems === 0) && gifs.length > 0 && gifs.every(g => g.mb < 2) && !failed.length && (!positions || !positions.moved.length);

console.log(JSON.stringify({ run: dir.split('/').pop(), harness: meta.harness, prompt: meta.prompt, seconds: meta.seconds, exit: meta.exit, pass, harnessError, skillUsed, improvised, cli, finalCheck, gifs, expect: { note: expect.note, failed }, positions, looked, saidLooked, costUsd, turns, final: final.slice(0, 600) }, null, 1));
