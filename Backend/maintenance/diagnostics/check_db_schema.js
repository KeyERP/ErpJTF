const db = require("../../src/config/db");
const fs = require("fs");
const path = require("path");

async function checkSchema() {
    const result = {
        tables: [],
        invoice: null,
        invoice_items: null
    };

    try {
        const [tables] = await db.query("SHOW TABLES");
        result.tables = tables;

        console.log("--- TABLE: invoice ---");
        try {
            const [invoiceCols] = await db.query("DESCRIBE invoice");
            result.invoice = invoiceCols;
        } catch (e) {
            result.invoice_error = e.message;
        }

        console.log("--- TABLE: invoice_items ---");
        try {
            const [itemCols] = await db.query("DESCRIBE invoice_items");
            result.invoice_items = itemCols;
        } catch (e) {
            result.invoice_items_error = e.message;
        }

        const outputPath = path.join(__dirname, '../backups/schema_result.json');
        fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));
        console.log(`Saved to ${outputPath}`);
        process.exit(0);
    } catch (err) {
        console.error("ERROR CHECKING SCHEMA:", err.message);
        const errorPath = path.join(__dirname, '../backups/schema_result.json');
        fs.writeFileSync(errorPath, JSON.stringify({ error: err.message }, null, 2));
        process.exit(1);
    }
}

checkSchema();
