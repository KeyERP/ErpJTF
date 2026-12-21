const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function applyMigration() {
    const sqlFile = path.join(__dirname, 'migration_v2.sql');

    if (!fs.existsSync(sqlFile)) {
        console.error(`❌ SQL file not found at: ${sqlFile}`);
        process.exit(1);
    }

    console.log(`🚀 Applying Phase 2 Migration...`);
    console.log(`📍 Host: ${process.env.DB_HOST || 'localhost'}`);

    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db',
            multipleStatements: true
        });

        const sql = fs.readFileSync(sqlFile, 'utf8');
        console.log(`📜 Executing migration script...`);
        await connection.query(sql);

        console.log(`✅ Migration applied successfully!`);
        await connection.end();
    } catch (error) {
        console.error(`❌ Error applying migration:`, error.message);
        process.exit(1);
    }
}

applyMigration();
