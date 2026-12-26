const assert = require('node:assert');
const { total } = require('./totals.js');

assert.ok(total('name,amount\na,1\nb,2\nc,3\n') > 0);
console.log('1 passed');
