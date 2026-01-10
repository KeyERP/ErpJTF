const mysql = require('mysql2/promise');
require('dotenv').config({ path: 'Backend/.env' });

(async () => {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db',
            port: Number(process.env.DB_PORT || 3306),
        });

        console.log('Adding audit columns to users table...');

        await connection.query(`
            ALTER TABLE users 
            ADD COLUMN IF NOT EXISTS created_by BIGINT DEFAULT NULL,
            ADD COLUMN IF NOT EXISTS updated_by BIGINT DEFAULT NULL
        `);

        console.log('Columns added successfully.');
        await connection.end();
    } catch (err) {
        console.error('Failed to update table:', err.message);
    }
})();
