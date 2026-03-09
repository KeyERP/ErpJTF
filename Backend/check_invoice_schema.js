const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkInvoiceSchema() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        const [rows] = await connection.query(`
            SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, COLUMN_TYPE
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'invoice'
            ORDER BY ORDINAL_POSITION
        `, [process.env.DB_NAME || 'vis_erp_db']);

        console.log('--- Invoice Table Columns ---');
        rows.forEach(r => console.log(`${r.COLUMN_NAME} (${r.COLUMN_TYPE})`));
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await connection.end();
    }
}

checkInvoiceSchema();
