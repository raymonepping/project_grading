// The two READMEs must not drift: a changed number in a shared table row, or a changed Develop section, fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(ROOT, 'scripts', 'readme-sync.mjs');

function copies() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-readme-'));
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.copyFileSync(path.join(ROOT, 'README.md'), path.join(dir, 'README.md'));
  fs.copyFileSync(path.join(ROOT, 'docs', 'README-long.md'), path.join(dir, 'docs', 'README-long.md'));
  const check = () => spawnSync(process.execPath, [script, path.join(dir, 'README.md'), path.join(dir, 'docs', 'README-long.md')], { encoding: 'utf8' });
  return { dir, check };
}

test('the two READMEs agree today', () => {
  const { dir, check } = copies();
  const r = check();
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /agree on \d+ shared table rows/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a changed number in a shared results row fails, naming the row', () => {
  const { dir, check } = copies();
  const long = path.join(dir, 'docs', 'README-long.md');
  const text = fs.readFileSync(long, 'utf8');
  assert.match(text, /\| Claude Sonnet, `make evals` \|/);
  fs.writeFileSync(long, text.replace(/(\| Claude Sonnet, `make evals` \|[^\n]*?)(\d+) of 183/, (m, a, n) => `${a}${Number(n) - 1} of 183`));
  const r = check();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /the row "Claude Sonnet, `make evals`" differs/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a changed Develop section fails', () => {
  const { dir, check } = copies();
  const short = path.join(dir, 'README.md');
  fs.writeFileSync(short, fs.readFileSync(short, 'utf8').replace('make help', 'make helps'));
  const r = check();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Develop section/);
  fs.rmSync(dir, { recursive: true, force: true });
});
