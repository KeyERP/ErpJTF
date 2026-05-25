const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });

async function runMigration() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true
  });

  try {
    const migrationPath = path.join(__dirname, "../../scripts/advanced_inventory_migration.sql");
    const sql = fs.readFileSync(migrationPath, "utf8");

    console.log("🚀 Running Advanced Inventory Migration...");
    
    // Split by semicolons and run one by one to handle potential errors
    const statements = sql
      .split(/;\s*$/m)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (let statement of statements) {
      console.log(`\nExecuting: ${statement.substring(0, 50)}...`);
      try {
        await connection.query(statement);
        console.log("✅ SUCCESS");
      } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
          console.log("ℹ️ Column already exists, skipping...");
        } else if (err.code === 'ER_DUP_KEYNAME') {
            console.log("ℹ️ Index already exists, skipping...");
        } else {
          console.error(`❌ FAILED: ${err.message}`);
          // Don't stop on table creation if it exists (though IF NOT EXISTS is in the SQL)
        }
      }
    }

    console.log("\n✅ Migration complete!");

  } catch (err) {
    console.error("❌ Fatal migration error:", err.message);
  } finally {
    await connection.end();
  }
}

runMigration();
