#!/usr/bin/env node
// The letters each with-skill run gave, per case and lens, from a `make evals` result.json: do repeat grades agree?
// It reads the last "## Grades" table a run wrote (the skill's own template and worked example are skipped:
// the template holds placeholders, the example has no "## Grades" heading).
// Usage: node scripts/eval-letters.mjs <result.json> [more result.json ...]
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const STEPS = ['F', 'D', 'C', 'B', 'B+', 'A', 'A+'];

export function gradesTable(trace) {
  const tables = [...trace.matchAll(/## Grades\n+((?:\|.*\n?)+)/g)].map((m) => m[1])
    .filter((t) => /^\|\s*Lens\s*\|/i.test(t) && !t.includes('<'));
  if (!tables.length) return null;
  const rows = {};
  for (const line of tables.at(-1).split('\n')) {
    const cells = line.split('|').slice(1, -1).map((c) => c.replace(/\*\*/g, '').trim());
    if (cells.length < 3 || /^-+$/.test(cells[1]) || /^lens$/i.test(cells[0])) continue;
    rows[cells[0].replace(/\s*\(.*\)$/, '')] = cells.slice(1, -1).map((c) => (c.match(/^(A\+|B\+|[ABCDF](?![\w+])|n\/a)/i) || [/not run/i.test(c) ? 'not run' : '?'])[0]).join(' / ');
  }
  return rows;
}

// Steps between the highest and lowest letter, per audience; n/a and missing cells don't count.
export function spread(values) {
  let worst = 0;
  const cols = Math.max(...values.map((v) => v.split(' / ').length));
  for (let i = 0; i < cols; i++) {
    const idx = values.map((v) => STEPS.indexOf(v.split(' / ')[i])).filter((n) => n >= 0);
    if (idx.length) worst = Math.max(worst, Math.max(...idx) - Math.min(...idx));
  }
  return worst;
}

const isMain = process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error('usage: node scripts/eval-letters.mjs <result.json> ...'); process.exit(2); }
  for (const file of files) {
    for (const c of JSON.parse(fs.readFileSync(file, 'utf8')).cases) {
      const runs = (c.arms.with || []).map((run) => gradesTable(JSON.stringify(run).replace(/\\+n/g, '\n').replace(/\\+"/g, '"')));
      const lenses = [...new Set(runs.flatMap((r) => Object.keys(r || {})))];
      console.log(`\n${c.name || c.id}: ${runs.length} runs, ${runs.filter(Boolean).length} with a Grades table`);
      for (const lens of lenses) {
        const vals = runs.map((r) => (r && r[lens]) || '-');
        console.log(`  ${lens.padEnd(22)} ${vals.join('  ').padEnd(44)} spread ${spread(vals.filter((v) => v !== '-'))}`);
      }
    }
  }
}
