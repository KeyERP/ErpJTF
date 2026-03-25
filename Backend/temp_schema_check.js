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
        const tables = ['stock_items', 'grn_items', 'stock_adjustment_items', 'stock_transfer_items'];
        for (const table of tables) {
            console.log(`--- ${table} ---`);
            const [cols] = await connection.query(`DESCRIBE ${table}`);
            console.log(cols.map(c => c.Field).join(', '));
        }
    } catch (err) {
        console.error('Error checking schema:', err);
    } finally {
        await connection.end();
    }
}

checkSchema();
