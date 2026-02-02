const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkColumns() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        const [rows] = await connection.query(`
            SELECT TABLE_NAME, COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN ('dispatch_notes', 'dispatch_note_items')
            ORDER BY TABLE_NAME, ORDINAL_POSITION
        `, [process.env.DB_NAME || 'vis_erp_db']);

        console.log('--- Database Columns ---');
        rows.forEach(r => console.log(`${r.TABLE_NAME}.${r.COLUMN_NAME}`));
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await connection.end();
    }
}

checkColumns();
