module.exports = (store) => (req, res, url) => {
  if (req.method !== 'GET' || url.pathname !== '/healthz') return false;
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ ok: true, links: store.list().length }));
  return true;
};
