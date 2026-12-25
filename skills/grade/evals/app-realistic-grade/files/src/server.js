const http = require('node:http');
const config = require('./config');
const log = require('./log');
const { createStore } = require('./store');
const { serveStatic } = require('./static');
const links = require('./routes/links');
const health = require('./routes/health');

function createApp(store) {
  const handlers = [health(store), links(store), serveStatic];
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      for (const handle of handlers) {
        if (await handle(req, res, url)) return;
      }
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'not found' }));
    } catch (err) {
      log(`error ${req.method} ${url.pathname}: ${err.message}`);
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end(err.stack);
    }
  });
}

if (require.main === module) {
  createApp(createStore(config.dataFile)).listen(config.port, () => log(`linkshelf listening on http://localhost:${config.port}`));
}

module.exports = { createApp };
