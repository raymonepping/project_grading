#!/usr/bin/env node
// The short README and docs/README-long.md share tables and the Develop section. They must say the same:
// every table row whose first cell both files use is identical, and so is everything from "## Develop" on.
// Links are compared as seen from the repo root, so "../NOTICE" in docs/ equals "NOTICE" in the README.
// Usage: node scripts/readme-sync.mjs [README.md] [docs/README-long.md]
import fs from 'node:fs';

const [shortPath = 'README.md', longPath = 'docs/README-long.md'] = process.argv.slice(2);
const fromDocs = (text) => text.replace(/\]\(\.\.\//g, '](').replace(/\]\((?!https?:|#|docs\/)([\w.-]+\.md)/g, '](docs/$1');
const short = fs.readFileSync(shortPath, 'utf8');
const long = fromDocs(fs.readFileSync(longPath, 'utf8'));

const rows = (text) => text.split('\n').filter((l) => l.startsWith('| ') && !/^\| -/.test(l));
const firstCell = (row) => row.split('|')[1].trim();
const longRows = new Map();
for (const r of rows(long)) longRows.set(firstCell(r), [...(longRows.get(firstCell(r)) ?? []), r]);

const problems = [];
let shared = 0;
for (const r of rows(short)) {
  const same = longRows.get(firstCell(r));
  if (!same) continue;
  shared++;
  if (!same.includes(r)) problems.push(`the row "${firstCell(r)}" differs:\n  ${shortPath}: ${r}\n  ${longPath}: ${same[0]}`);
}
const tail = (text) => text.slice(text.indexOf('\n## Develop'));
if (!short.includes('\n## Develop') || !long.includes('\n## Develop')) problems.push('one of them has no "## Develop" section');
else if (tail(short) !== tail(long)) problems.push(`the Develop section and what follows it differ between ${shortPath} and ${longPath}`);

if (problems.length) {
  for (const p of problems) console.log(`FAIL  ${p}`);
  process.exit(1);
}
console.log(`ok    ${shortPath} and ${longPath} agree on ${shared} shared table rows and the Develop section`);
