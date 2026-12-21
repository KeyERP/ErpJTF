const db = require('../src/config/db');
(async () => {
  const [cols] = await db.query('SHOW COLUMNS FROM stock_items');
  console.log(cols.map(c => c.Field).join(', '));
  process.exit();
})();
