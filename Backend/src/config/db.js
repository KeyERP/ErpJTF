const mysql = require("mysql2/promise");
require("dotenv").config();

// Read flag from .env
const DB_ENABLED = String(process.env.DB_ENABLED ?? "true") === "true";

let pool = null;

if (DB_ENABLED) {
  pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "vis_erp_db",
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
  });
}

module.exports = pool;
