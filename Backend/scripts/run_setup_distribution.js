const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function setup() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        multipleStatements: true
    });

    try {
        console.log('Applying distribution schema updates...');
        const sql = fs.readFileSync(path.join(__dirname, 'setup_distribution.sql'), 'utf8');
        await connection.query(sql);
        console.log('Schema updates applied successfully!');
    } catch (err) {
        console.error('Error applying schema updates:', err);
    } finally {
        await connection.end();
    }
}

setup();
