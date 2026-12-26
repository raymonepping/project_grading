const fs = require('node:fs');
fs.writeFileSync('.ran-lint', '');

const lines = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const bad = lines.flatMap((line, i) => (/\s+$/.test(line) ? [i + 1] : []));
for (const n of bad) console.log(`${process.argv[2]}:${n} trailing space`);
process.exit(bad.length ? 1 : 0);
