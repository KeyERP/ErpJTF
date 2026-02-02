const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkUsers() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        const [rows] = await connection.query('SHOW COLUMNS FROM users');
        console.log('users columns:', rows.map(r => r.Field).join(', '));
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await connection.end();
    }
}

checkUsers();
