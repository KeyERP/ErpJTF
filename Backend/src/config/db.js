const mysql = require("mysql2/promise");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, '..', '.env'), override: true });

// Enable/disable DB from env
const DB_ENABLED = String(process.env.DB_ENABLED ?? "true").toLowerCase() === "true";

let pool = null;

if (DB_ENABLED) {
  console.log(`📡 Attempting MySQL connection to: ${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || 3306}`);
  console.log(`👤 DB User: ${process.env.DB_USER || "root"}, DB Name: ${process.env.DB_NAME || "vis_erp_db"}`);

  pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "vis_erp_db",
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 100,
    dateStrings: true,
  });
}

// ✅ Always export something with .query() so BaseModel doesn't crash
module.exports =
  pool ||
  ({
    query: async () => {
      const err = new Error(
        "Database is disabled (DB_ENABLED=false). Enable DB or implement JSON fallback."
      );
      err.code = "DB_DISABLED";
      throw err;
    },
  });
