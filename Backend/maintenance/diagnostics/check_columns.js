const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, '../../.env') });

async function checkColumns() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const tables = ['stock_balances', 'stock_transactions', 'grn_items', 'stock_adjustment_items', 'stock_transfer_items'];
    const result = {};
    for (const table of tables) {
      try {
        const [rows] = await connection.query(`SHOW COLUMNS FROM ${table}`);
        result[table] = rows.map(row => row.Field);
      } catch (err) {
        result[table] = `Error: ${err.message}`;
      }
    }
    const outputPath = path.join(__dirname, '../backups/column_info.json');
    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));
    console.log(`Column info saved to ${outputPath}`);
  } catch (err) {
    console.error("Error checking columns:", err.message);
  } finally {
    await connection.end();
  }
}

checkColumns();
