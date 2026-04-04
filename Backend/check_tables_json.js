const mysql = require("mysql2/promise");
const fs = require("fs");
require("dotenv").config();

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
    fs.writeFileSync("table_list.json", JSON.stringify(tableNames, null, 2));
    console.log("Table list saved to table_list.json");
  } catch (err) {
    console.error("Error checking tables:", err.message);
  } finally {
    await connection.end();
  }
}

checkTables();
