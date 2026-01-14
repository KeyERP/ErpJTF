const db = require("./src/config/db");
const fs = require("fs");

async function checkData() {
    try {
        const [invoices] = await db.query("SELECT * FROM invoice");
        console.log("DB INVOICES COUNT:", invoices.length);
        fs.writeFileSync("db_invoices.json", JSON.stringify(invoices, null, 2));
        process.exit(0);
    } catch (err) {
        console.error("ERROR CHECKING DATA:", err.message);
        process.exit(1);
    }
}

checkData();
