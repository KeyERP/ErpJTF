const mysql = require('mysql2/promise');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    console.log("Updating forecast_requests table to include linked document info...");

    try {
        await connection.query(`
            ALTER TABLE forecast_requests 
            ADD COLUMN IF NOT EXISTS linked_document_id bigint(20) DEFAULT NULL,
            ADD COLUMN IF NOT EXISTS linked_document_type varchar(50) DEFAULT NULL;
        `);
        console.log("Columns added successfully.");
    } catch (err) {
        console.error("Migration failed:", err.message);
    } finally {
        await connection.end();
    }
}

migrate();
