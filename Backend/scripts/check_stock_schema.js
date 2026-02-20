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
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'invoice_items'
            ORDER BY ORDINAL_POSITION
        `, [process.env.DB_NAME || 'vis_erp_db']);

        console.log('--- stock_items Columns ---');
        rows.forEach(r => console.log(r.COLUMN_NAME));
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await connection.end();
    }
}

checkColumns();
