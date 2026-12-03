const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runMigration() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db',
        port: Number(process.env.DB_PORT || 3306),
        multipleStatements: true
    });

    try {
        console.log('Reading migration script...');
        const sql = fs.readFileSync(path.join(__dirname, 'update_inventory_audit_columns.sql'), 'utf8');

        console.log('Executing migration...');
        await connection.query(sql);

        console.log('Audit columns added successfully!');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await connection.end();
    }
}

runMigration();
