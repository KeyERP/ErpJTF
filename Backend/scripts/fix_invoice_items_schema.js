const db = require('../src/config/db');

async function addColumnIfNotExists(table, column, definition) {
    try {
        await db.query(`SELECT \`${column}\` FROM \`${table}\` LIMIT 1`);
        console.log(`Column ${column} exists in ${table}.`);
    } catch (e) {
        if (e.code === 'ER_BAD_FIELD_ERROR' || e.sqlState === '42S22') {
            console.log(`Adding column ${column} to ${table}...`);
            await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
            console.log(`Column ${column} added.`);
        } else {
            console.error(`Error checking column ${column}:`, e);
        }
    }
}

(async () => {
    try {
        console.log("Checking invoice_items schema...");
        await addColumnIfNotExists('invoice_items', 'item_name', 'VARCHAR(255)');
        await addColumnIfNotExists('invoice_items', 'uom', 'VARCHAR(50)');
        await addColumnIfNotExists('invoice_items', 'price', 'DECIMAL(15, 2)');
        await addColumnIfNotExists('invoice_items', 'discount_percentage', 'DECIMAL(5, 2)');
        await addColumnIfNotExists('invoice_items', 'discount_amount', 'DECIMAL(15, 2)');
        await addColumnIfNotExists('invoice_items', 'total', 'DECIMAL(15, 2)');
        await addColumnIfNotExists('invoice_items', 'item_id', 'INT');

        console.log("Schema check complete.");
        process.exit(0);
    } catch (error) {
        console.error("Schema fix failed:", error);
        process.exit(1);
    }
})();
