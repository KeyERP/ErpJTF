const db = require('../src/config/db');

async function migrate() {
  try {
    console.log("Checking balance_orders table columns...");
    const [cols] = await db.query("SHOW COLUMNS FROM balance_orders");
    const colNames = cols.map(c => c.Field);
    
    if (!colNames.includes('delivery_order_id')) {
      console.log("Adding delivery_order_id column to balance_orders table...");
      await db.query("ALTER TABLE balance_orders ADD COLUMN delivery_order_id BIGINT UNSIGNED NULL AFTER invoice_id");
      console.log("SUCCESS: delivery_order_id column added successfully.");
    } else {
      console.log("INFO: delivery_order_id column already exists in balance_orders.");
    }
  } catch (err) {
    console.error("Migration Error:", err.message);
  } finally {
    process.exit(0);
  }
}

migrate();
