const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function applySchema() {
    const sqlFile = path.join(__dirname, 'create_delivery_order_tables.sql');

    console.log(`🚀 Applying Delivery Order Schema...`);
    console.log(`📍 DB: ${process.env.DB_NAME || 'vis_erp_db'} on ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306}`);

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
        await connection.query(sql);

        console.log(`✅ Delivery Order tables created successfully!`);
        await connection.end();
    } catch (error) {
        console.error(`❌ Error applying schema:`, error.message);
    }
}

applySchema();
