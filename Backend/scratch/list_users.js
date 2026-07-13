const mysql = require("mysql2/promise");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

(async () => {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "vis_erp_db",
      port: Number(process.env.DB_PORT || 3306),
    });

    const [rows] = await connection.query("SELECT id, name, email, role, is_active FROM users LIMIT 20");
    console.log("USERS:");
    console.log(JSON.stringify(rows, null, 2));

    const [custRows] = await connection.query("SELECT id, customer_code, customer_name, customer_email FROM customers LIMIT 5");
    console.log("CUSTOMERS:");
    console.log(JSON.stringify(custRows, null, 2));

  } catch (err) {
    console.error("DB error:", err.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
})();
