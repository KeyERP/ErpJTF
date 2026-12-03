const db = require("../../src/config/db");
const fs = require("fs");
const path = require("path");

async function checkData() {
    try {
        const [invoices] = await db.query("SELECT * FROM invoice");
        console.log("DB INVOICES COUNT:", invoices.length);
        const outputPath = path.join(__dirname, '../backups/db_invoices.json');
        fs.writeFileSync(outputPath, JSON.stringify(invoices, null, 2));
        console.log(`Saved to ${outputPath}`);
        process.exit(0);
    } catch (err) {
        console.error("ERROR CHECKING DATA:", err.message);
        process.exit(1);
    }
}

checkData();
