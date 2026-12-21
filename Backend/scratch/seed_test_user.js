const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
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

    console.log("Checking if loadtest@example.com exists...");
    const [rows] = await connection.query("SELECT id FROM users WHERE email = ? LIMIT 1", ["loadtest@example.com"]);
    
    const hashedPassword = await bcrypt.hash("password123", 10);
    
    if (rows.length > 0) {
      console.log("User loadtest@example.com exists. Updating password...");
      await connection.query(
        "UPDATE users SET password = ?, role = 'admin', is_active = 1 WHERE email = ?",
        [hashedPassword, "loadtest@example.com"]
      );
      console.log("User updated successfully.");
    } else {
      console.log("User loadtest@example.com does not exist. Creating user...");
      await connection.query(
        "INSERT INTO users (name, email, password, role, is_active) VALUES (?, ?, ?, ?, ?)",
        ["Load Test Admin", "loadtest@example.com", hashedPassword, "admin", 1]
      );
      console.log("User created successfully.");
    }

  } catch (err) {
    console.error("Failed to seed test user:", err.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
})();
