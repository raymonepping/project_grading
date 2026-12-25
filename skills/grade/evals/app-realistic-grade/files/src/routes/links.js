const { validateLink } = require('../validate');

async function readJson(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return JSON.parse(body);
}

function send(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(data));
  return true;
}

module.exports = (store) => async (req, res, url) => {
  if (url.pathname === '/api/links' && req.method === 'GET') {
    return send(res, 200, store.list());
  }
  if (url.pathname === '/api/links' && req.method === 'POST') {
    const body = await readJson(req);
    const { value, errors } = validateLink(body);
    if (errors) return send(res, 400, { errors });
    return send(res, 201, store.add(value));
  }
  const match = url.pathname.match(/^\/api\/links\/([\w-]+)$/);
  if (match && req.method === 'DELETE') {
    store.remove(match[1]);
    res.writeHead(204);
    res.end();
    return true;
  }
  return false;
};
