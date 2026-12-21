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
    for (const tableName of ['grn_header', 'grn_items']) {
      const [rows] = await connection.query(`
        SELECT COLUMN_NAME, DATA_TYPE 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
      `, [process.env.DB_NAME || "vis_erp_db", tableName]);

      console.log(`\n=== Table: ${tableName} ===`);
      rows.forEach(r => console.log(`  ${r.COLUMN_NAME} (${r.DATA_TYPE})`));
    }
  } catch (err) {
    console.error("Error inspecting tables:", err);
  } finally {
    await connection.end();
  }
}

main();
