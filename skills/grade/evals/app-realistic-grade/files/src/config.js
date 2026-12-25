const path = require('node:path');

module.exports = {
  port: Number(process.env.PORT) || 8080,
  dataFile: process.env.LINKSHELF_DATA || path.join(__dirname, '..', '.data', 'links.json'),
};
