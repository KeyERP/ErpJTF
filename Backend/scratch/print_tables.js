const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "vis_erp_db",
    port: Number(process.env.DB_PORT || 3306),
  });

  try {
    const targetTables = [
      'grn_header', 
      'inventory_issues', 
      'inventory_issue_items', 
      'stock_adjustments', 
      'stock_adjustment_items',
      'stock_transfers',
      'stock_transfer_items',
      'material_returns',
      'material_return_items'
    ];
    for (const table of targetTables) {
      try {
        const [columns] = await connection.query(`DESCRIBE \`${table}\``);
        console.log(`\n================ ${table} ================`);
        columns.forEach(c => {
          console.log(`- ${c.Field}: ${c.Type} | Null: ${c.Null} | Key: ${c.Key} | Default: ${c.Default}`);
        });
      } catch (err) {
        console.log(`Table ${table} not found or error:`, err.message);
      }
    }
  } finally {
    await connection.end();
  }
}

main().catch(err => {
  console.error("Error:", err);
});
