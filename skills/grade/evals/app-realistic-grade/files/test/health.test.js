const test = require('node:test');
const assert = require('node:assert');
const { startApp } = require('./helpers');

test('healthz reports ok and a link count', async () => {
  const app = await startApp();
  const body = await (await fetch(`${app.base}/healthz`)).json();
  assert.deepStrictEqual(body, { ok: true, links: 0 });
  app.close();
});
