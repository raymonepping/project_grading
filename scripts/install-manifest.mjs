#!/usr/bin/env node
// Tells which installed copies this project wrote and nobody changed since, so that make install FORCE=1
// and make uninstall delete only those. A fork, an edited copy or another author's skill is never touched.
//   node scripts/install-manifest.mjs write <dest>   after an install: record a SHA-256 of every file
//   node scripts/install-manifest.mjs check <dest>   exit 0 only when <dest> still holds exactly that
// A copy installed before this record existed counts when it equals, byte for byte, the release it names.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RECORD = '.grade-install.json';
const IGNORED = new Set([RECORD, '.DS_Store']);
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// Every file under dir, relative, with its hash; null when the copy holds a symlink (never ours).
function hashes(dir, rel = '') {
  const out = {};
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    if (IGNORED.has(e.name)) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isSymbolicLink()) return null;
    if (e.isDirectory()) {
      const sub = hashes(dir, r);
      if (!sub) return null;
      Object.assign(out, sub);
    } else out[r] = sha(fs.readFileSync(path.join(dir, r)));
  }
  return out;
}

const git = (...a) => spawnSync('git', ['-C', repo, ...a], { maxBuffer: 1 << 26 });
const NO_TAGS = 'git fetch --tags in this checkout, then run it again';

// The files of skills/grade at one release tag, without its test cases; null when the tag is absent.
function atTag(tag) {
  const list = git('ls-tree', '-r', '--name-only', tag, '--', 'skills/grade');
  if (list.status !== 0) return null;
  const out = {};
  for (const f of list.stdout.toString().split('\n').filter((f) => f && !f.startsWith('skills/grade/evals/'))) {
    out[f.slice('skills/grade/'.length)] = sha(git('show', `${tag}:${f}`).stdout);
  }
  return out;
}

// The release the copy names; a copy that names none (1.0.0 did not) is matched against every release tag.
function released(dest, have) {
  const v = (fs.readFileSync(path.join(dest, 'SKILL.md'), 'utf8').match(/with grade (\d+\.\d+\.\d+)/) || [])[1];
  if (v) {
    const want = atTag(`v${v}`);
    return want ? [want, `release v${v}`] : [null, `this checkout has no tag v${v} to compare it with (${NO_TAGS})`];
  }
  const tags = git('tag', '-l', 'v*').stdout.toString().split('\n').filter(Boolean);
  if (!tags.length) return [null, `it names no version, and this checkout has no release tags (${NO_TAGS})`];
  const hit = tags.find((t) => { const want = atTag(t); return want && !differs(have, want); });
  return hit ? [atTag(hit), `release ${hit}`] : [null, 'it names no version and equals no release'];
}

function differs(have, want) {
  const extra = Object.keys(have).filter((f) => !(f in want));
  const missing = Object.keys(want).filter((f) => !(f in have));
  const changed = Object.keys(want).filter((f) => f in have && have[f] !== want[f]);
  if (extra.length) return `${extra[0]} was added`;
  if (missing.length) return `${missing[0]} is missing`;
  if (changed.length) return `${changed[0]} was changed`;
  return '';
}

const [mode, destArg] = process.argv.slice(2);
const dest = path.resolve(destArg ?? '');
if (mode === 'write') {
  fs.writeFileSync(path.join(dest, RECORD), `${JSON.stringify(hashes(dest), null, 1)}\n`);
} else if (mode === 'check') {
  const fail = (why) => { console.log(`${dest}: ${why}`); process.exit(1); };
  if (!fs.existsSync(path.join(dest, 'SKILL.md'))) fail('not a skill this project installed');
  const have = hashes(dest);
  if (!have) fail('holds a symlink, so it is not a copy this project wrote');
  const recorded = path.join(dest, RECORD);
  const [want, from] = fs.existsSync(recorded) ? [JSON.parse(fs.readFileSync(recorded, 'utf8')), 'what make install wrote'] : released(dest, have);
  if (!want) fail(`no install record, and ${from}`);
  const why = differs(have, want);
  if (why) fail(`differs from ${from}: ${why}`);
} else {
  console.error('usage: node scripts/install-manifest.mjs write|check <dest>');
  process.exit(2);
}
