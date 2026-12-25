const assert = require('assert');
const { execFileSync } = require('child_process');
const out = execFileSync('node', ['tally.js', 'sample.txt'], { encoding: 'utf8' });
assert.strictEqual(out.trim(), 'sample.txt: 2 lines, 6 words');
console.log('1 test passed');
