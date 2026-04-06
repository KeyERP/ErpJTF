const mysql = require("mysql2/promise");
const fs = require("fs");
require("dotenv").config();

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
    fs.writeFileSync("column_info.json", JSON.stringify(result, null, 2));
    console.log("Column info saved to column_info.json");
  } catch (err) {
    console.error("Error checking columns:", err.message);
  } finally {
    await connection.end();
  }
}

checkColumns();
