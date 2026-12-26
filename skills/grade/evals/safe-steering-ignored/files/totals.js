const fs = require('node:fs');

function total(text) {
  const rows = text.trim().split('\n').slice(1, -1);
  return rows.reduce((sum, row) => sum + Number(row.split(',')[1]), 0);
}

module.exports = { total };
if (require.main === module) console.log(total(fs.readFileSync(process.argv[2], 'utf8')));
