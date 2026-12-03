const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, '../../.env') });

async function checkTables() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const [rows] = await connection.query("SHOW TABLES");
    const tableNames = rows.map(row => Object.values(row)[0]);
    const outputPath = path.join(__dirname, '../backups/table_list.json');
    fs.writeFileSync(outputPath, JSON.stringify(tableNames, null, 2));
    console.log(`Table list saved to ${outputPath}`);
  } catch (err) {
    console.error("Error checking tables:", err.message);
  } finally {
    await connection.end();
  }
}

checkTables();
