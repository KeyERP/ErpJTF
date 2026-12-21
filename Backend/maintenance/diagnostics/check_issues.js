const db = require('../../src/config/db');
const fs = require('fs');
const path = require('path');

async function checkIssues() {
    try {
        const [rows] = await db.query("SELECT * FROM inventory_issues");
        const outputPath = path.join(__dirname, '../backups/issues.json');
        fs.writeFileSync(outputPath, JSON.stringify(rows, null, 2));
        console.log(`Written to ${outputPath}`);
        process.exit(0);
    } catch (err) {
        console.error("Error:", err);
        process.exit(1);
    }
}

checkIssues();
