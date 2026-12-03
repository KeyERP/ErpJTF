const mysql = require('mysql2/promise');
require('dotenv').config({ path: '../.env' });

async function addAdditionalInfo() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    console.log("Connected to DB. Adding additional_info and remarks to invoice table...");

    try {
        await connection.query("ALTER TABLE invoice ADD COLUMN additional_info TEXT NULL AFTER salesman_code");
        console.log("Added additional_info column to invoice table.");
    } catch (e) {
        console.log("additional_info column might already exist:", e.message);
    }

    try {
        await connection.query("ALTER TABLE invoice ADD COLUMN remarks TEXT NULL AFTER additional_info");
        console.log("Added remarks column to invoice table.");
    } catch (e) {
        console.log("remarks column might already exist:", e.message);
    }

    await connection.end();
    console.log("Migration complete!");
}

addAdditionalInfo().catch(console.error);
