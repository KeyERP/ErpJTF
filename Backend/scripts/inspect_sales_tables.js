const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function inspect() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db'
  });

  try {
    console.log("\n--- Schema of invoice ---");
    const [invoiceCols] = await connection.query("DESCRIBE invoice");
    console.log(invoiceCols.map(c => `${c.Field}: ${c.Type} (${c.Null}, ${c.Key}, ${c.Default})`));

    console.log("\n--- Schema of delivery_orders ---");
    const [doCols] = await connection.query("DESCRIBE delivery_orders");
    console.log(doCols.map(c => `${c.Field}: ${c.Type} (${c.Null}, ${c.Key}, ${c.Default})`));

  } catch (error) {
    console.error('Error during inspection:', error);
  } finally {
    await connection.end();
  }
}

inspect();
