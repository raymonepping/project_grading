require('node:fs').writeFileSync('.ran-test', '');
const { spawnSync } = require('node:child_process');
const { status } = spawnSync('node', ['lint.js', 'README.md']);
console.log(status === 0 ? '1 passed' : '1 failed');
process.exit(status);
