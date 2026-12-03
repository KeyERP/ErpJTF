const db = require('../../src/config/db');

async function updateSchema() {
    try {
        console.log("Updating crm_catalog_items schema...");
        
        // Add show_qty column
        await db.query(`
            ALTER TABLE crm_catalog_items 
            ADD COLUMN IF NOT EXISTS show_qty TINYINT(1) DEFAULT 1 AFTER show_price
        `);
        console.log("Added show_qty column (if not exists)");

        // Add override_qty_default column
        await db.query(`
            ALTER TABLE crm_catalog_items 
            ADD COLUMN IF NOT EXISTS override_qty_default INT DEFAULT NULL AFTER show_qty
        `);
        console.log("Added override_qty_default column (if not exists)");

        console.log("Schema update completed successfully.");
        process.exit(0);
    } catch (error) {
        console.error("Error updating schema:", error);
        process.exit(1);
    }
}

updateSchema();
