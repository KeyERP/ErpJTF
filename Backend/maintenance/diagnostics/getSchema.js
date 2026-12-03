const db = require('../../src/config/db');
const fs = require('fs');
const path = require('path');

async function extractSchema() {
    try {
        console.log("Extracting schema...");
        const [tables] = await db.query("SHOW TABLES;");
        const schema = {};

        for (let row of tables) {
            const tableName = Object.values(row)[0];
            const [columns] = await db.query(`SHOW COLUMNS FROM ??`, [tableName]);
            schema[tableName] = columns.map(c => ({ Field: c.Field, Type: c.Type }));
        }

        const outputPath = path.join(__dirname, '../backups/schema.json');
        fs.writeFileSync(outputPath, JSON.stringify(schema, null, 2));
        console.log(`Schema saved to ${outputPath}`);
        process.exit(0);
    } catch (err) {
        console.error("Error extracting schema:", err);
        process.exit(1);
    }
}

extractSchema();
