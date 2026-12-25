#!/usr/bin/env node
const fs = require('fs');
const args = process.argv.slice(2);
const files = args.filter(a => !a.startsWith('--'));
if (files.length === 0) { console.log('usage: tally <file>... [--json]'); process.exit(0); }
for (const f of files) {
  let text;
  try { text = fs.readFileSync(f, 'utf8'); }
  catch (e) { console.log(`cannot read ${f}`); continue; }
  const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  const words = text.split(/\s+/).filter(Boolean).length;
  console.log(`${f}: ${lines} lines, ${words} words`);
}
