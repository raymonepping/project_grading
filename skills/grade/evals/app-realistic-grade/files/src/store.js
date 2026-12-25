const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// A JSON file store. Writes go to a temp file first, then rename, so a crash never leaves half a file.
function createStore(file) {
  function read() {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }
  function write(links) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(links, null, 2));
    fs.renameSync(tmp, file);
  }
  return {
    list: () => read(),
    add(link) {
      const links = read();
      const saved = { ...link, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
      links.push(saved);
      write(links);
      return saved;
    },
    remove(id) {
      const links = read();
      const kept = links.filter((l) => l.id !== id);
      if (kept.length === links.length) return false;
      write(kept);
      return true;
    },
  };
}

module.exports = { createStore };
