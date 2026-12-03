const db = require('../src/config/db');

async function migrate() {
  try {
    console.log("Checking stock_items table columns...");
    const [cols] = await db.query("SHOW COLUMNS FROM stock_items");
    const colNames = cols.map(c => c.Field);
    
    if (!colNames.includes('low_selling_price')) {
      console.log("Adding low_selling_price column to stock_items table...");
      await db.query("ALTER TABLE stock_items ADD COLUMN low_selling_price DECIMAL(12,2) DEFAULT 0.00 AFTER cost_price");
      console.log("SUCCESS: low_selling_price column added successfully.");
    } else {
      console.log("INFO: low_selling_price column already exists.");
    }
  } catch (err) {
    console.error("Migration Error:", err.message);
  } finally {
    process.exit(0);
  }
}

migrate();
