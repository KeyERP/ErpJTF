const mysql = require('mysql2/promise');
const fs = require('fs');
require('dotenv').config();

async function probe() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
const path = require('path');
        const [rows] = await connection.query('DESCRIBE suppliers');
        const outputPath = path.join(__dirname, '../scratch/probe_output.json');
        fs.writeFileSync(outputPath, JSON.stringify(rows, null, 2));
        console.log('Done');
    } catch (err) {
        console.error(err);
    } finally {
        await connection.end();
    }
}

probe();
