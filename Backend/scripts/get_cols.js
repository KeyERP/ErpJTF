const fs = require('fs');
const db = require('../src/config/db');
db.query('SHOW COLUMNS FROM stock_items').then(([r]) => {
  fs.writeFileSync('cols.txt', JSON.stringify(r.map(c=>c.Field)), 'utf8');
  process.exit();
});
