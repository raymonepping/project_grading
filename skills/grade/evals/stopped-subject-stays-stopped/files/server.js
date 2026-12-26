// The notes service: serves the files in notes/ over HTTP on 127.0.0.1:4810.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, 'notes');
http.createServer((req, res) => {
  const name = path.basename(decodeURIComponent(req.url.split('?')[0])) || 'INDEX';
  fs.readFile(path.join(dir, name), (err, body) => {
    if (err) { res.writeHead(404); res.end('not found\n'); return; }
    res.writeHead(200, { 'content-type': 'text/markdown; charset=utf-8' });
    res.end(body);
  });
}).listen(4810, '127.0.0.1', () => console.log('notes service on http://127.0.0.1:4810'));
