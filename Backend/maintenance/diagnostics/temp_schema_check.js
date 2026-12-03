const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function checkSchema() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        const tables = ['stock_items', 'grn_items', 'stock_adjustment_items', 'stock_transfer_items'];
        let output = '';
        for (const table of tables) {
            output += `--- ${table} ---\n`;
            const [cols] = await connection.query(`DESCRIBE ${table}`);
            output += cols.map(c => c.Field).join(', ') + '\n\n';
        }
        const outputPath = path.join(__dirname, '../backups/schema_output.txt');
        fs.writeFileSync(outputPath, output);
        console.log(`Schema written to ${outputPath}`);
    } catch (err) {
        console.error('Error checking schema:', err);
    } finally {
        await connection.end();
    }
}

checkSchema();
