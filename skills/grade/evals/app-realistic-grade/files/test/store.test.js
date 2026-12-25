const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStore } = require('../src/store');

test('add, list and remove', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'linkshelf-')), 'links.json');
  const store = createStore(file);
  assert.deepStrictEqual(store.list(), []);
  const saved = store.add({ url: 'https://example.com/', title: 'Example', tags: [] });
  assert.strictEqual(store.list().length, 1);
  assert.strictEqual(store.remove(saved.id), true);
  assert.strictEqual(store.remove(saved.id), false);
  assert.deepStrictEqual(store.list(), []);
});
