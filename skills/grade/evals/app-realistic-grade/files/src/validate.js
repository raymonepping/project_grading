const { normalizeTags } = require('./tags');

function validateLink(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { errors: ['body must be a JSON object'] };
  const errors = [];
  let url;
  try { url = new URL(body.url); } catch { errors.push('url must be an absolute URL'); }
  if (url && !['http:', 'https:'].includes(url.protocol)) errors.push('url must be http or https');
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) errors.push('title is required');
  if (title.length > 200) errors.push('title is at most 200 characters');
  const tags = body.tags === undefined ? [] : body.tags;
  if (!Array.isArray(tags) || !tags.every((t) => typeof t === 'string')) errors.push('tags must be a list of strings');
  if (errors.length) return { errors };
  return { value: { url: url.href, title, tags: normalizeTags(tags) } };
}

module.exports = { validateLink };
