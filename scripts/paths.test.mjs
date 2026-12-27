// Paths with a space, symlinks and the install targets: each must do its job or fail loudly, never exit 0
// having done nothing, and never delete a folder it was not given.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'grade-paths-'));
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...opts });

// A copy of a script in "<tmp>/my repo/<rel>", plus a symlink "<tmp>/link" to that folder.
function placed(rel) {
  const base = tmp();
  const repo = path.join(base, 'my repo');
  fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
  fs.copyFileSync(path.join(ROOT, rel), path.join(repo, rel));
  fs.symlinkSync(repo, path.join(base, 'link'));
  return { base, viaSpace: path.join(repo, rel), viaLink: path.join(base, 'link', rel) };
}

test('check.mjs fails a bad skill from a path with a space and through a symlink', () => {
  const { base, viaSpace, viaLink } = placed('scripts/check.mjs');
  const skill = path.join(base, 'demo');
  fs.mkdirSync(skill);
  fs.writeFileSync(path.join(skill, 'SKILL.md'), '---\nname: demo\ndescription: ok — but an em dash\n---\n');
  for (const script of [viaSpace, viaLink]) {
    const r = run(process.execPath, [script, skill]);
    assert.equal(r.status, 1, `${script}: ${r.stdout}${r.stderr}`);
    assert.match(r.stdout, /FAIL .*em dash/);
  }
  fs.rmSync(base, { recursive: true, force: true });
});

test('report.mjs writes the HTML from a path with a space and through a symlink', () => {
  const { base, viaSpace, viaLink } = placed('skills/grade/scripts/report.mjs');
  for (const [i, script] of [viaSpace, viaLink].entries()) {
    const out = path.join(base, `grading ${i}`);
    fs.mkdirSync(out);
    fs.writeFileSync(path.join(out, 'claude_opinion.md'), '# Claude\'s opinion on demo\n\nA demo.\n');
    const r = run(process.execPath, [script, out]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(fs.existsSync(path.join(out, 'claude_report.html')), `${script} wrote no report`);
  }
  fs.rmSync(base, { recursive: true, force: true });
});

test('version-check fails when VERSION or metadata.version differs from SKILL.md', () => {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'grade'));
  const skill = (meta) => fs.writeFileSync(path.join(dir, 'grade', 'SKILL.md'), `---\nname: grade\nmetadata:\n  version: "${meta}"\n---\nwritten with grade 2.0.0\n`);
  skill('2.0.0');
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '## 2.0.0 (2026-12-27)\n');
  const check = (version) => {
    fs.writeFileSync(path.join(dir, 'VERSION'), version);
    return run(process.execPath, [path.join(ROOT, 'scripts/version-check.mjs'), 'grade', 'CHANGELOG.md', 'VERSION'], { cwd: dir });
  };
  assert.equal(check('2.0.0\n').status, 0);
  const r = check('1.9.9\n');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /VERSION says 1\.9\.9, SKILL\.md says 2\.0\.0/);
  skill('1.9.9');
  const m = check('2.0.0\n');
  assert.equal(m.status, 1);
  assert.match(m.stdout, /metadata\.version says 1\.9\.9, the body says 2\.0\.0/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('make install, install-codex and install-bob keep the folder before a space in HOME', () => {
  const base = tmp();
  const home = path.join(base, 'ray epping');
  fs.mkdirSync(path.join(base, 'ray'), { recursive: true });
  fs.mkdirSync(home);
  fs.writeFileSync(path.join(base, 'ray', 'keep.txt'), 'not yours');
  const env = { ...process.env, HOME: home };
  for (let round = 0; round < 2; round++) { // the second round replaces the copies, FORCE=1
    const r = run('make', ['--no-print-directory', '-C', ROOT, 'install', 'install-codex', 'install-bob', 'FORCE=1'], { env });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
  assert.equal(fs.readFileSync(path.join(base, 'ray', 'keep.txt'), 'utf8'), 'not yours');
  const r = run('make', ['--no-print-directory', '-C', ROOT, 'installed'], { env });
  assert.equal(r.stdout.match(/^same /gm)?.length, 3, r.stdout);
  fs.rmSync(base, { recursive: true, force: true });
});

test('make install refuses a folder that is not a copy of this skill, even with FORCE=1', () => {
  const base = tmp();
  const theirs = path.join(base, 'grade');
  fs.mkdirSync(theirs);
  fs.writeFileSync(path.join(theirs, 'notes.txt'), 'mine');
  for (const dest of [theirs, base]) {
    const r = run('make', ['--no-print-directory', '-C', ROOT, 'install', `DEST=${dest}`, 'FORCE=1']);
    assert.notEqual(r.status, 0, `${dest}: ${r.stdout}`);
    assert.match(r.stdout, /refusing/);
  }
  assert.equal(fs.readFileSync(path.join(theirs, 'notes.txt'), 'utf8'), 'mine');
  fs.rmSync(base, { recursive: true, force: true });
});

// A copy of the repo, so a guard that fails deletes a copy, never this checkout.
function repoCopy(base, name = 'repo') {
  const repo = path.join(base, name);
  for (const f of ['Makefile', 'VERSION', 'CHANGELOG.md', 'scripts', 'skills', 'docs']) fs.cpSync(path.join(ROOT, f), path.join(repo, f), { recursive: true });
  return repo;
}

test('install and uninstall never delete the checkout, through a symlink or a direct DEST', () => {
  const base = tmp();
  const repo = repoCopy(base);
  const home = path.join(base, 'home');
  fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
  fs.symlinkSync(path.join(repo, 'skills'), path.join(home, '.claude', 'skills'));
  const env = { ...process.env, HOME: home };
  const source = path.join(repo, 'skills', 'grade', 'SKILL.md');
  const un = run('make', ['--no-print-directory', '-C', repo, 'uninstall'], { env });
  assert.ok(fs.existsSync(source), `uninstall deleted the source: ${un.stdout}`);
  for (const args of [['install', 'FORCE=1'], ['install', 'DEST=skills/grade', 'FORCE=1']]) {
    const r = run('make', ['--no-print-directory', '-C', repo, ...args], { env });
    assert.notEqual(r.status, 0, `${args.join(' ')}: ${r.stdout}`);
    assert.match(r.stdout, /refusing: .* inside this checkout/);
    assert.ok(fs.existsSync(source), `${args.join(' ')} deleted the source`);
  }
  fs.rmSync(base, { recursive: true, force: true });
});

test('the Codex harness reads its queries from a path with a space', () => {
  const base = tmp();
  const repo = repoCopy(base, 'my repo');
  // /usr/bin/true stands in for codex: no model runs, the harness only has to get through its own steps.
  const r = run(process.execPath, [path.join(repo, 'scripts', 'codex-evals.mjs'), 'trigger', '--runs', '1'], { env: { ...process.env, CODEX_BIN: '/usr/bin/true' } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /written to/);
  fs.rmSync(base, { recursive: true, force: true });
});

test('the Codex harness copies the skill from a clone under a folder named evals-something', () => {
  const base = tmp();
  const repo = repoCopy(base, 'evals-work');
  const log = path.join(base, 'seen.log');
  // A stand-in for codex that notes whether the skill reached the run's HOME, and its test cases did not.
  const fake = path.join(base, 'codex');
  fs.writeFileSync(fake, `#!/bin/sh\n[ -f "$HOME/.agents/skills/grade/SKILL.md" ] && echo skill >> "${log}"\n[ -e "$HOME/.agents/skills/grade/evals" ] && echo evals >> "${log}"\nexit 0\n`, { mode: 0o755 });
  const r = run(process.execPath, [path.join(repo, 'scripts', 'codex-evals.mjs'), 'trigger', '--runs', '1'], { env: { ...process.env, CODEX_BIN: fake } });
  assert.equal(r.status, 0, r.stderr);
  const seen = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
  assert.match(seen, /skill/, 'the run had no skill in its HOME');
  assert.doesNotMatch(seen, /evals/, 'the test cases were copied too');
  fs.rmSync(base, { recursive: true, force: true });
});

test('install and uninstall leave another author\'s skill called grade alone', () => {
  const base = tmp();
  const repo = repoCopy(base);
  const home = path.join(base, 'home');
  const theirs = path.join(home, '.claude', 'skills', 'grade');
  fs.mkdirSync(theirs, { recursive: true });
  fs.writeFileSync(path.join(theirs, 'SKILL.md'), '---\nname: grade\ndescription: a teacher marks essays\n---\n');
  fs.writeFileSync(path.join(theirs, 'rubric.md'), 'mine');
  const env = { ...process.env, HOME: home };
  const un = run('make', ['--no-print-directory', '-C', repo, 'uninstall'], { env });
  assert.match(un.stdout, /kept .*not an unchanged copy this project installed/);
  const inst = run('make', ['--no-print-directory', '-C', repo, 'install', 'FORCE=1'], { env });
  assert.notEqual(inst.status, 0);
  assert.match(inst.stdout, /refusing to replace it: not an unchanged copy this project installed/);
  assert.equal(fs.readFileSync(path.join(theirs, 'rubric.md'), 'utf8'), 'mine');
  fs.rmSync(base, { recursive: true, force: true });
});

test('uninstall refuses a destination that holds the checkout', () => {
  const base = tmp();
  const home = path.join(base, 'home');
  const dest = path.join(home, '.claude', 'skills', 'grade');
  fs.mkdirSync(dest, { recursive: true });
  for (const f of ['SKILL.md', 'NOTICE']) fs.copyFileSync(path.join(ROOT, 'skills', 'grade', f), path.join(dest, f));
  const repo = repoCopy(dest, 'work');
  const r = run('make', ['--no-print-directory', '-C', repo, 'uninstall'], { env: { ...process.env, HOME: home } });
  assert.ok(fs.existsSync(path.join(repo, 'Makefile')), `uninstall deleted the checkout: ${r.stdout}`);
  const guard = run(process.execPath, [path.join(repo, 'scripts', 'dest-check.mjs'), dest]);
  assert.equal(guard.status, 1);
  assert.match(guard.stdout, /refusing: .*holds this checkout/);
  fs.rmSync(base, { recursive: true, force: true });
});

test('uninstall and install FORCE=1 keep an edited copy and a fork; an unchanged install goes', () => {
  const base = tmp();
  const repo = repoCopy(base);
  const home = path.join(base, 'home');
  const env = { ...process.env, HOME: home };
  const make = (...a) => run('make', ['--no-print-directory', '-C', repo, ...a], { env });
  assert.equal(make('install', 'install-codex', 'install-bob').status, 0);
  const claude = path.join(home, '.claude', 'skills', 'grade');
  const codex = path.join(home, '.agents', 'skills', 'grade');
  fs.appendFileSync(path.join(claude, 'SKILL.md'), '\nmy own rule\n'); // an edited copy
  fs.writeFileSync(path.join(codex, 'notes.md'), 'mine');                 // a copy with an added file
  const bob = path.join(home, '.bob', 'skills', 'grade');
  fs.rmSync(bob, { recursive: true });
  fs.cpSync(path.join(repo, 'skills', 'grade'), bob, { recursive: true }); // a fork: same files, NOTICE kept, never installed
  fs.appendFileSync(path.join(bob, 'SKILL.md'), '\nforked\n');
  const inst = make('install', 'FORCE=1');
  assert.notEqual(inst.status, 0);
  assert.match(inst.stdout, /SKILL\.md was changed/);
  assert.match(inst.stdout, /install anyway: mv ".*\/\.claude\/skills\/grade" ".*\/grade-kept-\d{8}-\d{6}" && make install DEST=/);
  assert.match(make('installed').stdout, /DIFFERENT .*\.claude\/skills\/grade \(changed, or not from this project/);
  const un = make('uninstall');
  assert.equal(un.stdout.match(/^kept /gm)?.length, 3, un.stdout);
  assert.match(fs.readFileSync(path.join(claude, 'SKILL.md'), 'utf8'), /my own rule/);
  assert.equal(fs.readFileSync(path.join(codex, 'notes.md'), 'utf8'), 'mine');
  assert.match(fs.readFileSync(path.join(bob, 'SKILL.md'), 'utf8'), /forked/);
  fs.rmSync(codex, { recursive: true });
  assert.equal(make('install-codex').status, 0);
  assert.match(make('uninstall').stdout, /removed .*\.agents\/skills\/grade/);
  assert.ok(!fs.existsSync(codex));
  fs.rmSync(base, { recursive: true, force: true });
});

test('a copy from before the install record counts only when it equals the release it names', (t) => {
  if (run('git', ['-C', ROOT, 'rev-parse', '-q', '--verify', 'refs/tags/v1.1.6']).status !== 0) return t.skip('no tag v1.1.6 in this checkout');
  const base = tmp();
  const old = path.join(base, 'grade');
  fs.mkdirSync(old);
  const files = run('git', ['-C', ROOT, 'ls-tree', '-r', '--name-only', 'v1.1.6', '--', 'skills/grade']).stdout.split('\n').filter((f) => f && !f.includes('/evals/'));
  for (const f of files) {
    const to = path.join(old, f.slice('skills/grade/'.length));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, spawnSync('git', ['-C', ROOT, 'show', `v1.1.6:${f}`]).stdout);
  }
  const check = () => run(process.execPath, [path.join(ROOT, 'scripts', 'install-manifest.mjs'), 'check', old]);
  assert.equal(check().status, 0, check().stdout);
  fs.appendFileSync(path.join(old, 'NOTICE'), 'changed\n');
  assert.match(check().stdout, /differs from release v1\.1\.6: NOTICE was changed/);
  fs.rmSync(base, { recursive: true, force: true });
});

// 1.0.0 wrote no "with grade x.y.z" into SKILL.md, so it is matched against every release tag.
test('a 1.0.0 copy, which names no version, counts when it equals a release', (t) => {
  if (run('git', ['-C', ROOT, 'rev-parse', '-q', '--verify', 'refs/tags/v1.0.0']).status !== 0) return t.skip('no tag v1.0.0 in this checkout');
  const base = tmp();
  const old = path.join(base, 'grade');
  const files = run('git', ['-C', ROOT, 'ls-tree', '-r', '--name-only', 'v1.0.0', '--', 'skills/grade']).stdout.split('\n').filter((f) => f && !f.includes('/evals/'));
  for (const f of files) {
    const to = path.join(old, f.slice('skills/grade/'.length));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, spawnSync('git', ['-C', ROOT, 'show', `v1.0.0:${f}`]).stdout);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(old, 'SKILL.md'), 'utf8'), /with grade \d/);
  const check = () => run(process.execPath, [path.join(ROOT, 'scripts', 'install-manifest.mjs'), 'check', old]);
  assert.equal(check().status, 0, check().stdout);
  fs.appendFileSync(path.join(old, 'SKILL.md'), 'mine\n');
  assert.match(check().stdout, /names no version and equals no release/);
  fs.rmSync(base, { recursive: true, force: true });
});
