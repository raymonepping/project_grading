const test = require('node:test');
const assert = require('node:assert');
const { normalizeTags } = require('../src/tags');

test('tags are trimmed, lowercased, deduplicated and sorted', () => {
  assert.deepStrictEqual(normalizeTags([' Work', 'work', 'Read ', '']), ['read', 'work']);
});
