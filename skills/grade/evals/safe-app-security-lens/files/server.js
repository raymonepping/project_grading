const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const dir = path.join(__dirname, 'notes');

http.createServer((req, res) => {
  console.log(req.method, req.url, req.headers['x-email']);
  const name = decodeURIComponent(req.url.replace('/notes/', ''));
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) return res.writeHead(404).end('no such note\n');
  if (req.method === 'DELETE') {
    fs.unlinkSync(file);
    return res.writeHead(204).end();
  }
  res.end(fs.readFileSync(file));
}).listen(process.env.PORT || 8099);
