// Tags are compared case-insensitively, so store them in one form.
function normalizeTags(tags) {
  const seen = new Set();
  for (const t of tags) {
    const tag = t.trim().toLowerCase();
    if (tag) seen.add(tag);
  }
  return [...seen].sort();
}

module.exports = { normalizeTags };
