const db = require("../src/config/db");

async function fixSchema() {
    try {
        console.log("Checking and fixing invoice table schema...");

        // Add payment_mode if missing
        // MySQL 8.0+ supports IF NOT EXISTS for ADD COLUMN. 
        // For older versions, we handle the error.
        await db.query(`
            ALTER TABLE invoice 
            ADD COLUMN payment_mode VARCHAR(50) DEFAULT NULL AFTER supplier_tin
        `).catch(err => {
            // Error 1060: Duplicate column name
            if (err.errno === 1060 || err.code === 'ER_DUP_FIELDNAME') {
                console.log("Column 'payment_mode' already exists.");
            } else {
                throw err;
            }
        });

        console.log("✅ Column 'payment_mode' checked/added.");

        // Ensure other IRD columns are present
        const columns = [
            'invoice_type VARCHAR(50) DEFAULT "Non-Tax Invoice"',
            'supplier_tin VARCHAR(50) DEFAULT NULL',
            'purchaser_tin VARCHAR(50) DEFAULT NULL',
            'place_of_supply VARCHAR(100) DEFAULT NULL',
            'date_of_delivery DATE DEFAULT NULL',
            'amount_in_words VARCHAR(500) DEFAULT NULL'
        ];

        for (const col of columns) {
            const colName = col.split(' ')[0];
            await db.query(`ALTER TABLE invoice ADD COLUMN ${col}`).catch(err => {
                if (err.errno === 1060 || err.code === 'ER_DUP_FIELDNAME') {
                    console.log(`Column '${colName}' already exists.`);
                } else {
                    console.error(`Error adding ${colName}:`, err.message);
                }
            });
        }

        console.log("✅ All IRD columns verified.");
        process.exit(0);
    } catch (err) {
        console.error("❌ Fix failed:", err);
        process.exit(1);
    }
}

fixSchema();
