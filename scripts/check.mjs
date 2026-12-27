#!/usr/bin/env node
// Checks a skill folder before it ships: frontmatter, references, test cases,
// writing rules and private leftovers. Usage: node scripts/check.mjs [skill-dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PRIVATE = [
  /\/Users\/[a-z]/i,            // a home folder on a Mac
  /~\/Documents\/VSC/,          // the maker's workspace
  /\braymon/i, /\brepping\b/i,  // the maker's names
  /\bvault_[a-z]+/,             // the maker's lab repos
  /\bHashiCorp SE\b/,
];

const LICENCE_FILES = new Set(['LICENSE', 'NOTICE']);

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fields = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-z_-]+):\s?(.*)$/);
    if (kv) fields[kv[1]] = kv[2];
  }
  return fields;
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

export function checkSkill(dir) {
  const problems = [];
  const skillFile = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(skillFile)) return ['SKILL.md is missing'];
  const text = fs.readFileSync(skillFile, 'utf8');

  const fm = frontmatter(text);
  if (!fm) problems.push('SKILL.md has no frontmatter block');
  else {
    const allowed = new Set(['name', 'description', 'license', 'allowed-tools', 'metadata', 'compatibility']);
    for (const k of Object.keys(fm)) if (!allowed.has(k)) problems.push(`frontmatter key not allowed: ${k}`);
    if (!/^[a-z0-9-]{1,64}$/.test(fm.name ?? '')) problems.push('name must be lowercase letters, digits and hyphens, at most 64');
    if (fm.name && fm.name !== path.basename(dir)) problems.push(`name "${fm.name}" differs from the folder "${path.basename(dir)}"`);
    const d = fm.description ?? '';
    if (!d) problems.push('description is empty');
    if (d.length > 1024) problems.push(`description is ${d.length} characters (limit 1024)`);
    if (/[<>]/.test(d)) problems.push('description contains < or >');
    if (/: /.test(d)) problems.push('description contains ": ", which breaks YAML as a plain value');
  }

  // Every reference and script SKILL.md names must ship with it.
  for (const ref of new Set([...text.matchAll(/\b((?:references|scripts)\/[\w./-]+\.(?:md|mjs|js|sh|py))\b/g)].map((m) => m[1]))) {
    if (!fs.existsSync(path.join(dir, ref))) problems.push(`SKILL.md points at ${ref}, which does not exist`);
  }

  const evals = path.join(dir, 'evals');
  if (!fs.existsSync(evals)) problems.push('no evals/ folder: nothing shows the skill works');
  else {
    const cases = fs.readdirSync(evals, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name);
    if (cases.length === 0) problems.push('evals/ has no test cases');
    for (const c of cases) {
      const cd = path.join(evals, c);
      for (const f of ['prompt.md', 'case.yaml']) if (!fs.existsSync(path.join(cd, f))) problems.push(`evals/${c}: ${f} is missing`);
      const yaml = fs.existsSync(path.join(cd, 'case.yaml')) ? fs.readFileSync(path.join(cd, 'case.yaml'), 'utf8') : '';
      if (yaml && !/^schema_version: "[\d.]+"$/m.test(yaml)) problems.push(`evals/${c}: schema_version must be a quoted string`);
      if (yaml && !new RegExp(`^name: ${c}$`, 'm').test(yaml)) problems.push(`evals/${c}: case.yaml name differs from the folder`);
      const gd = path.join(cd, 'graders');
      const graders = fs.existsSync(gd) ? fs.readdirSync(gd).filter(f => f.endsWith('.md')) : [];
      if (graders.length === 0) problems.push(`evals/${c}: no graders`);
      for (const g of graders) {
        if (!/^---\ntype: \w+\n/.test(fs.readFileSync(path.join(gd, g), 'utf8'))) problems.push(`evals/${c}/graders/${g}: missing its type header`);
      }
    }
  }

  // Every text file ships (scripts, JSON, fixtures), so every one is read; binary files are skipped.
  for (const f of walk(dir)) {
    const rel = path.relative(dir, f);
    const buf = fs.readFileSync(f);
    if (buf.includes(0)) continue;
    const body = buf.toString('utf8');
    if (body.includes('—')) problems.push(`${rel}: contains an em dash`);
    if (LICENCE_FILES.has(rel)) continue; // the licence must name its author (NOTICE term 1)
    for (const re of PRIVATE) if (re.test(body)) problems.push(`${rel}: private reference matches ${re}`);
  }
  return problems;
}

// Run as a script: compare real paths, so a space (%20 in the URL) or a symlink still counts.
const isMain = () => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } };
if (isMain()) {
  const dir = path.resolve(process.argv[2] ?? 'skills/grade');
  const problems = checkSkill(dir);
  for (const p of problems) console.log(`FAIL  ${p}`);
  console.log(problems.length ? `${problems.length} problem(s) in ${path.basename(dir)}` : `ok    ${path.basename(dir)}: frontmatter, references, test cases, writing and privacy`);
  process.exit(problems.length ? 1 : 0);
}
