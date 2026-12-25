const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/server');
const { createStore } = require('../src/store');

// Start the app on a free port with an empty store in a temp folder.
async function startApp() {
  const store = createStore(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'linkshelf-')), 'links.json'));
  const server = createApp(store);
  await new Promise((resolve) => server.listen(0, resolve));
  return { base: `http://localhost:${server.address().port}`, close: () => server.close() };
}

module.exports = { startApp };
