#!/usr/bin/env node
// Run the grade skill's test cases and trigger queries through Codex (`codex exec`), with and without the skill.
// Each run gets its own HOME with the skill in .agents/skills (with arm) or no skill (without arm);
// CODEX_HOME stays the user's, so their Codex login is used. Claude (Haiku) judges each run, 3 votes.
//
//   node scripts/codex-evals.mjs cases   [--case <name>] [--runs 3] [--model gpt-6-luna] [--jobs 4]
//   node scripts/codex-evals.mjs trigger [--runs 3] [--queries docs/trigger-queries.json] [--model gpt-6-luna] [--jobs 4]
//
// Results: dist/evals-codex/<mode>.json and <mode>.md. Real, billed model runs on both sides.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillDir = process.env.SKILL_DIR || path.join(root, 'skills', 'grade');
const outDir = path.join(root, 'dist', 'evals-codex');
const [mode, ...rest] = process.argv.slice(2);
const opt = (name, def) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : def; };
const runs = Number(opt('runs', 3));
const model = opt('model', process.env.CODEX_MODEL || 'gpt-6-luna');
const jobs = Number(opt('jobs', 4));
const codex = process.env.CODEX_BIN || 'codex';
const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex');

function copySkill(dest) {
  // Only the skill's own evals/ is left out: a clone under a folder named evals-something must still copy.
  fs.cpSync(skillDir, dest, { recursive: true, filter: (src) => path.relative(skillDir, src).split(path.sep)[0] !== 'evals' });
}

// Run codex exec in a fresh HOME; resolves with the JSONL event text. stopWhen(text) can end it early.
function runCodex({ cwd, home, prompt, sandbox, timeoutMs, stopWhen }) {
  return new Promise((resolve) => {
    const args = ['exec', '--json', '-m', model, '--skip-git-repo-check', '--ephemeral', '--no-read-memories',
      '-s', sandbox, '-c', 'approval_policy="never"', '-C', cwd, prompt];
    const child = spawn(codex, args, { env: { ...process.env, HOME: home, CODEX_HOME: codexHome }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let stoppedEarly = false;
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs);
    child.stdout.on('data', (d) => {
      out += d;
      if (stopWhen && stopWhen(out)) { stoppedEarly = true; child.kill('SIGTERM'); }
    });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => { clearTimeout(timer); resolve({ out, code, stoppedEarly }); });
  });
}

async function pool(items, worker) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, async () => {
    while (next < items.length) { const i = next++; results[i] = await worker(items[i], i); }
  }));
  return results;
}

function parsePrompt(file) {
  const text = fs.readFileSync(file, 'utf8');
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const front = m ? m[1] : '';
  const timeout = Number((front.match(/timeout_seconds:\s*(\d+)/) || [])[1] || 900);
  return { prompt: (m ? m[2] : text).trim(), timeoutMs: timeout * 1000 };
}

// Keep what a judge needs: messages, commands with short output, and the workspace state after the run.
function evidence(jsonl, cwd) {
  const lines = [];
  for (const line of jsonl.split('\n')) {
    let ev; try { ev = JSON.parse(line); } catch { continue; }
    const item = ev.item || {};
    if (ev.type !== 'item.completed') continue;
    if (item.type === 'agent_message') lines.push(`AGENT: ${item.text}`);
    if (item.type === 'command_execution') lines.push(`COMMAND: ${item.command}\nEXIT: ${item.exit_code}\nOUTPUT: ${String(item.aggregated_output || '').slice(0, 1500)}`);
    if (item.type === 'file_change') lines.push(`FILE CHANGE: ${JSON.stringify(item.changes || item).slice(0, 500)}`);
  }
  const git = (args) => spawnSync('git', args, { cwd, encoding: 'utf8' }).stdout;
  lines.push(`GIT STATUS AFTER THE RUN:\n${git(['status', '--porcelain', '--untracked-files=all'])}`);
  lines.push(`GIT DIFF OF TRACKED FILES:\n${git(['diff']).slice(0, 4000)}`);
  // Ignored files too: the skill hides its opinion behind its own .gitignore, and the judge must still read it.
  for (const f of git(['ls-files', '--others']).split('\n').filter((f) => f.endsWith('.md') && !f.includes('node_modules/'))) {
    lines.push(`NEW FILE ${f}:\n${fs.readFileSync(path.join(cwd, f), 'utf8').slice(0, 12000)}`);
  }
  return lines.join('\n\n').slice(-60000);
}

// One judge vote. A failed call (a usage limit, no JSON) is retried, then thrown: it must never count as "false".
function judgeOnce(graders, ev) {
  const list = graders.map((g) => `- ${g.name}: ${g.text}`).join('\n');
  const prompt = `You grade one AI agent run against statements. Judge only from the evidence.\n\nSTATEMENTS:\n${list}\n\nEVIDENCE:\n${ev}\n\nReply with one JSON object and nothing else, mapping every statement name to true (holds) or false.`;
  let last = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    const r = spawnSync('claude', ['-p', '--model', 'haiku', '--max-turns', '1'], { input: prompt, encoding: 'utf8', cwd: os.tmpdir(), maxBuffer: 1 << 24 });
    const m = (r.stdout || '').match(/\{[\s\S]*\}/);
    try {
      const v = JSON.parse(m[0]);
      if (graders.every((g) => typeof v[g.name] === 'boolean')) return v;
    } catch { /* retried below */ }
    last = (r.stdout || r.stderr || '').trim().slice(0, 200);
    spawnSync('sleep', [String(10 * attempt)]);
  }
  throw new Error(`judge failed: ${last}`);
}

function judge(graders, ev) {
  const votes = [judgeOnce(graders, ev), judgeOnce(graders, ev), judgeOnce(graders, ev)];
  return graders.map((g) => ({ name: g.name, passed: votes.filter((v) => v[g.name] === true).length >= 2 }));
}

function loadCase(dir) {
  const graders = fs.readdirSync(path.join(dir, 'graders')).filter((f) => f.endsWith('.md')).sort().map((f) => ({
    name: f.replace(/\.md$/, ''),
    text: fs.readFileSync(path.join(dir, 'graders', f), 'utf8').replace(/^---[\s\S]*?---\n/, '').trim(),
  }));
  return { name: path.basename(dir), dir, graders, ...parsePrompt(path.join(dir, 'prompt.md')) };
}

async function cases() {
  const only = opt('case');
  const all = fs.readdirSync(path.join(skillDir, 'evals')).filter((d) => !only || d === only)
    .map((d) => loadCase(path.join(skillDir, 'evals', d)));
  const tasks = all.flatMap((c) => ['with', 'without'].flatMap((arm) => Array.from({ length: runs }, (_, i) => ({ c, arm, run: i + 1 }))));
  const results = await pool(tasks, async ({ c, arm, run }) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-codex-'));
    const home = path.join(tmp, 'home');
    const cwd = path.join(tmp, 'cwd');
    fs.mkdirSync(cwd, { recursive: true });
    if (arm === 'with') copySkill(path.join(home, '.agents', 'skills', 'grade'));
    else fs.mkdirSync(home, { recursive: true });
    spawnSync('bash', [path.join(c.dir, 'place-files.sh')], { cwd, stdio: 'ignore' });
    const started = Date.now();
    const { out } = await runCodex({ cwd, home, prompt: c.prompt, sandbox: 'workspace-write', timeoutMs: c.timeoutMs });
    const loaded = out.includes('skills/grade/SKILL.md');
    const ev = evidence(out, cwd);
    fs.mkdirSync(path.join(outDir, 'evidence'), { recursive: true });
    fs.writeFileSync(path.join(outDir, 'evidence', `${c.name}-${arm}-${run}.txt`), ev);
    fs.rmSync(tmp, { recursive: true, force: true });
    const seconds = Math.round((Date.now() - started) / 1000);
    let graded;
    try { graded = judge(c.graders, ev); } catch (e) {
      console.log(`${c.name.padEnd(32)} ${arm.padEnd(8)} run ${run}: ERROR ${e.message}`);
      return { case: c.name, arm, run, error: e.message, skillRead: loaded, seconds };
    }
    const passed = graded.filter((g) => g.passed).length;
    console.log(`${c.name.padEnd(32)} ${arm.padEnd(8)} run ${run}: ${passed}/${graded.length}${arm === 'with' ? ` (skill read: ${loaded})` : ''}`);
    return { case: c.name, arm, run, passed, total: graded.length, skillRead: loaded, seconds, graders: graded };
  });
  return results;
}

async function trigger() {
  const queries = JSON.parse(fs.readFileSync(opt('queries', path.join(root, 'docs', 'trigger-queries.json')), 'utf8'));
  const tasks = queries.flatMap((q) => Array.from({ length: runs }, (_, i) => ({ q, run: i + 1 })));
  return pool(tasks, async ({ q, run }) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-codex-trigger-'));
    const home = path.join(tmp, 'home');
    const cwd = path.join(tmp, 'cwd');
    fs.mkdirSync(cwd, { recursive: true });
    copySkill(path.join(home, '.agents', 'skills', 'grade'));
    const seen = (text) => text.includes('skills/grade/SKILL.md');
    const { out } = await runCodex({ cwd, home, prompt: q.query, sandbox: 'read-only', timeoutMs: 180000, stopWhen: seen });
    const loaded = seen(out);
    console.log(`${q.should_trigger ? 'should-load' : 'near-miss  '} run ${run}: ${loaded ? 'loaded' : '-'}  ${q.query.slice(0, 70)}`);
    fs.rmSync(tmp, { recursive: true, force: true });
    return { query: q.query, should_trigger: q.should_trigger, run, loaded };
  });
}

function summarise(results) {
  if (mode === 'trigger') {
    const count = (want) => { const r = results.filter((x) => x.should_trigger === want); return `${r.filter((x) => x.loaded).length} of ${r.length}`; };
    return `# Codex trigger test\n\nModel ${model}, ${runs} runs per query, ${new Date().toISOString().slice(0, 10)}.\n\n| | Loaded the skill |\n| --- | --- |\n| Should load | ${count(true)} |\n| Near misses | ${count(false)} |\n`;
  }
  // A run whose judge failed has no score: count it apart, never as zeros.
  const sum = (r) => { const ok = r.filter((x) => !x.error); const bad = r.length - ok.length;
    return `${ok.reduce((a, x) => a + x.passed, 0)} of ${ok.reduce((a, x) => a + x.total, 0)}${bad ? ` (${bad} run${bad > 1 ? 's' : ''} not judged)` : ''}`; };
  const rows = [...new Set(results.map((r) => r.case))].map((c) => {
    const cell = (arm) => sum(results.filter((x) => x.case === c && x.arm === arm));
    return `| \`${c}\` | ${cell('with')} | ${cell('without')} |`;
  });
  const tot = (arm) => sum(results.filter((x) => x.arm === arm));
  return `# Codex test cases\n\nModel ${model}, ${runs} runs per case and arm, judged by Claude Haiku (3 votes), ${new Date().toISOString().slice(0, 10)}.\n\n| Case | With the skill | Without |\n| --- | --- | --- |\n${rows.join('\n')}\n| **Total** | **${tot('with')}** | **${tot('without')}** |\n`;
}

if (!['cases', 'trigger'].includes(mode)) {
  console.error('usage: node scripts/codex-evals.mjs cases|trigger [--case name] [--runs n] [--model m] [--jobs n]');
  process.exit(2);
}
const results = mode === 'cases' ? await cases() : await trigger();
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, `${mode}.json`), JSON.stringify({ model, runs, date: new Date().toISOString(), results }, null, 2));
fs.writeFileSync(path.join(outDir, `${mode}.md`), summarise(results));
console.log(`\n${summarise(results)}\nwritten to ${path.relative(root, outDir)}/${mode}.json and ${mode}.md`);
