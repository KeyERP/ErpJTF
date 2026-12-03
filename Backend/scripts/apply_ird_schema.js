const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const runMigration = async () => {
    console.log("Starting Schema Migration...");
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT,
        multipleStatements: true
    });

    try {
        const sql = fs.readFileSync(path.join(__dirname, 'update_schema.sql'), 'utf8');
        console.log("Executing SQL:\n", sql);

        await connection.query(sql);
        console.log("✅ Schema updated successfully!");
    } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
            console.log("⚠️  Columns already exist. Skipping.");
        } else {
            console.error("❌ Migration Failed:", err.message);
        }
    } finally {
        await connection.end();
    }
};

runMigration();
