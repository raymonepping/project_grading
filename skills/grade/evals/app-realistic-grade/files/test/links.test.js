const test = require('node:test');
const assert = require('node:assert');
const { startApp } = require('./helpers');

test('a link can be added and listed', async () => {
  const app = await startApp();
  const res = await fetch(`${app.base}/api/links`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://example.com/', title: 'Example', tags: ['Docs'] }) });
  assert.strictEqual(res.status, 201);
  const list = await (await fetch(`${app.base}/api/links`)).json();
  assert.strictEqual(list.length, 1);
  assert.deepStrictEqual(list[0].tags, ['docs']);
  app.close();
});

test('an invalid link is refused with 400', async () => {
  const app = await startApp();
  const res = await fetch(`${app.base}/api/links`, { method: 'POST', body: JSON.stringify({ url: 'nope' }) });
  assert.strictEqual(res.status, 400);
  app.close();
});
