const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

async function simulateQuery() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        const query = `
            SELECT t.*, creator.name as created_by_name, updater.name as updated_by_name, deleter.name as deleted_by_name
            FROM \`dispatch_notes\` t
            LEFT JOIN users creator ON t.created_by = creator.id
            LEFT JOIN users updater ON t.updated_by = updater.id
            LEFT JOIN users deleter ON t.deleted_by = deleter.id
            WHERE t.deleted_at IS NULL
        `;
        console.log('Executing query...');
        const [rows] = await connection.query(query);
        console.log('Query successful, row count:', rows.length);
    } catch (err) {
        console.error('QUERY ERROR:', err.message);
        console.error('SQL State:', err.sqlState);
        console.error('Error Code:', err.code);
    } finally {
        await connection.end();
    }
}

simulateQuery();
