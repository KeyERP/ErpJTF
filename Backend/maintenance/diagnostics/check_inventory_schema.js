const db = require("../../src/config/db");
const fs = require("fs");
const path = require("path");

async function checkInventorySchema() {
    const tables = ['stock_items', 'stock_balances', 'stock_transactions', 'grn', 'grn_items', 'stock_adjustments', 'stock_transfers'];
    const result = {};

    try {
        for (const table of tables) {
            console.log(`Checking schema for: ${table}`);
            try {
                const [cols] = await db.query(`DESCRIBE ${table}`);
                result[table] = cols;
            } catch (e) {
                result[table] = { error: e.message };
            }
        }

        const outputPath = path.join(__dirname, '../backups/inventory_schema.json');
        fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));
        console.log(`Schema saved to ${outputPath}`);
        process.exit(0);
    } catch (err) {
        console.error("ERROR checking inventory schema:", err.message);
        process.exit(1);
    }
}

checkInventorySchema();
