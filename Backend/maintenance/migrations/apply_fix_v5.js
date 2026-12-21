const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function runFix() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db',
        multipleStatements: true
    });

    try {
        const sql = fs.readFileSync(path.join(__dirname, '../../scripts/fix_soft_delete_v5.sql'), 'utf8');
        console.log('Applying fix...');
        await connection.query(sql);
        console.log('Fix applied successfully');
    } catch (err) {
        console.error('Error applying fix:', err);
    } finally {
        await connection.end();
    }
}

runFix();
