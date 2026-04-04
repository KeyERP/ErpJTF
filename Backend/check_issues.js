const db = require('./src/config/db');
const fs = require('fs');

async function checkIssues() {
    try {
        const [rows] = await db.query("SELECT * FROM inventory_issues");
        fs.writeFileSync('issues.json', JSON.stringify(rows, null, 2));
        console.log("Written to issues.json");
        process.exit(0);
    } catch (err) {
        console.error("Error:", err);
        process.exit(1);
    }
}

checkIssues();
