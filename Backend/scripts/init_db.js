const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function initDb() {
    const sqlFile = path.join(__dirname, '../../scripts/db/vis_erp_db.sql');

    if (!fs.existsSync(sqlFile)) {
        console.error(`❌ SQL file not found at: ${sqlFile}`);
        process.exit(1);
    }

    console.log(`🚀 Initializing Database...`);
    console.log(`📍 Host: ${process.env.DB_HOST || 'localhost'}`);
    console.log(`📍 Port: ${process.env.DB_PORT || 3306}`);
    console.log(`📍 User: ${process.env.DB_USER || 'root'}`);
    console.log(`📍 DB:   ${process.env.DB_NAME || 'vis_erp_db'}`);

    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            multipleStatements: true
        });

        // Create DB if not exists
        console.log(`🔧 Ensuring database exists...`);
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'vis_erp_db'}\``);
        await connection.query(`USE \`${process.env.DB_NAME || 'vis_erp_db'}\``);

        // Read and run the SQL file
        const sql = fs.readFileSync(sqlFile, 'utf8');
        console.log(`📜 Executing SQL file... (this may take a moment)`);
        await connection.query(sql);

        console.log(`✅ Database initialized successfully!`);
        await connection.end();

        // Automatically seed admin
        console.log(`🤖 Seeding default admin...`);
        require('./seed_admin');
    } catch (error) {
        console.error(`❌ Error initializing database:`, error.message);
        process.exit(1);
    }
}

initDb();
