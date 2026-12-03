const mysql = require('mysql2/promise');
require('dotenv').config({ path: '../.env' });

async function checkSchema() {
    console.log('Connecting to DB with:', {
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        console.log('Connected! Checking schema...');

        console.log('\n--- INVOICE TABLE ---');
        try {
            const [invoiceColumns] = await connection.query('DESCRIBE invoice');
            console.log(invoiceColumns.map(c => `${c.Field} (${c.Type})`).join('\n'));
        } catch (e) { console.error("Error describing invoice:", e.message); }

        console.log('\n--- INVOICE_ITEMS TABLE ---');
        try {
            const [itemsColumns] = await connection.query('DESCRIBE invoice_items');
            console.log(itemsColumns.map(c => `${c.Field} (${c.Type})`).join('\n'));
        } catch (e) { console.error("Error describing invoice_items:", e.message); }

        await connection.end();
    } catch (err) {
        console.error('FATAL ERROR:', err);
    }
}

checkSchema();
