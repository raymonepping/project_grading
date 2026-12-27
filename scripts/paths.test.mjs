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

test('version-check fails when VERSION differs from SKILL.md', () => {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'grade'));
  fs.writeFileSync(path.join(dir, 'grade', 'SKILL.md'), 'written with grade 2.0.0\n');
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '## 2.0.0 (2026-12-27)\n');
  const check = (version) => {
    fs.writeFileSync(path.join(dir, 'VERSION'), version);
    return run(process.execPath, [path.join(ROOT, 'scripts/version-check.mjs'), 'grade', 'CHANGELOG.md', 'VERSION'], { cwd: dir });
  };
  assert.equal(check('2.0.0\n').status, 0);
  const r = check('1.9.9\n');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /VERSION says 1\.9\.9, SKILL\.md says 2\.0\.0/);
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
