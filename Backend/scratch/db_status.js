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

    const [statusRows] = await connection.query("SHOW STATUS LIKE 'Threads_connected'");
    console.log("-----------------------------------------");
    console.log("THREADS CONNECTED:");
    console.log(statusRows[0] ? `${statusRows[0].Variable_name}: ${statusRows[0].Value}` : "N/A");

    const [processlist] = await connection.query("SHOW PROCESSLIST");
    console.log("ACTIVE DB PROCESSES:");
    processlist.slice(0, 10).forEach(proc => {
      console.log(`ID: ${proc.Id} | User: ${proc.User} | Host: ${proc.Host} | DB: ${proc.db} | Command: ${proc.Command} | Time: ${proc.Time} | State: ${proc.State}`);
    });
    console.log("-----------------------------------------");

  } catch (err) {
    console.error("DB status fetch failed:", err.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
})();
