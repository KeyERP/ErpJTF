const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function main() {
  console.log("DB_HOST:", process.env.DB_HOST);
  console.log("DB_USER:", process.env.DB_USER);
  console.log("DB_NAME:", process.env.DB_NAME);

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "vis_erp_db",
    port: Number(process.env.DB_PORT || 3306),
  });

  try {
    const [tables] = await connection.query("SHOW TABLES");
    console.log("Tables in database:", tables.map(t => Object.values(t)[0]));

    const targetTables = ['warehouses', 'locations', 'stock_balances', 'stock_transactions', 'stock_items'];
    for (const table of targetTables) {
      try {
        const [columns] = await connection.query(`DESCRIBE \`${table}\``);
        console.log(`\n--- Schema for ${table} ---`);
        console.table(columns.map(c => ({
          Field: c.Field,
          Type: c.Type,
          Null: c.Null,
          Key: c.Key,
          Default: c.Default,
          Extra: c.Extra
        })));
      } catch (err) {
        console.log(`Table ${table} not found or error describing:`, err.message);
      }
    }
  } finally {
    await connection.end();
  }
}

main().catch(err => {
  console.error("Error:", err);
});
