const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkSchema() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        const [dnCols] = await connection.query('DESCRIBE dispatch_notes');
        console.log('--- dispatch_notes ---');
        console.log(JSON.stringify(dnCols, null, 2));

        const [dniCols] = await connection.query('DESCRIBE dispatch_note_items');
        console.log('--- dispatch_note_items ---');
        console.log(JSON.stringify(dniCols, null, 2));
    } catch (err) {
        console.error('Error checking schema:', err);
    } finally {
        await connection.end();
    }
}

checkSchema();
