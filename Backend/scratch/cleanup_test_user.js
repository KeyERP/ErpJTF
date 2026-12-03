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

    console.log("Removing loadtest@example.com user...");
    const [result] = await connection.query("DELETE FROM users WHERE email = ?", ["loadtest@example.com"]);
    console.log(`Removed ${result.affectedRows} user(s).`);

  } catch (err) {
    console.error("Cleanup failed:", err.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
})();
