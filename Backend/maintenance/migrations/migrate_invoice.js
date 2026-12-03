const db = require("../../src/config/db");

async function migrate() {
    try {
        console.log("Adding discount_percentage to invoice table...");
        await db.query("ALTER TABLE invoice ADD COLUMN discount_percentage decimal(5,2) DEFAULT 0 AFTER discount_amount");
        console.log("Migration successful!");
        process.exit(0);
    } catch (err) {
        if (err.code === 'ER_DUP_COLUMN' || err.code === 'ER_DUP_FIELDNAME') {
            console.log("Column discount_percentage already exists.");
            process.exit(0);
        }
        console.error("Migration failed:", err.message);
        process.exit(1);
    }
}

migrate();
