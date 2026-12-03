const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Adjust path to point to the .env file in the root backend directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db',
    port: Number(process.env.DB_PORT || 3306),
    multipleStatements: true
};

async function runMigration() {
    let connection;
    try {
        console.log('Connecting to database...');
        console.log(`Host: ${dbConfig.host}, User: ${dbConfig.user}, DB: ${dbConfig.database}`);

        connection = await mysql.createConnection(dbConfig);
        console.log('Connected.');

        const sqlPath = path.join(__dirname, 'create_inventory_tables.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        console.log('Executing migration script...');
        await connection.query(sql);
        console.log('Migration completed successfully.');

    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        if (connection) await connection.end();
    }
}

runMigration();
