const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function inspectTables() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        const [invoiceCols] = await connection.query('DESCRIBE invoice');
        const [taxesCols] = await connection.query('DESCRIBE taxes');

        fs.writeFileSync('schema_info.json', JSON.stringify({ invoice: invoiceCols, taxes: taxesCols }, null, 2));
        console.log('Schema info written to schema_info.json');

    } catch (err) {
        console.error('Inspection failed:', err);
    } finally {
        await connection.end();
    }
}

inspectTables();
