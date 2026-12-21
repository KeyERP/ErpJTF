const mysql = require('mysql2/promise');
require('dotenv').config({ path: './.env' }); // Fixed path relative to CWD (Backend)

async function checkCustomerSchema() {
    console.log('--- CHECKING CUSTOMER SCHEMA ---');
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT
        });

        const [columns] = await connection.query('DESCRIBE customers');
        const fieldNames = columns.map(c => c.Field);
        console.log('Columns:', fieldNames);
        console.log('Has "email" column?', fieldNames.includes('email'));

        // Also check if there's data for ID 1 
        console.log('\n--- CHECKING DATA FOR ID 1 ---');
        const [rows] = await connection.query('SELECT * FROM customers LIMIT 1');
        console.log('Customer Data:', rows[0]);
        if (rows[0]) {
            console.log('Email Value:', rows[0].email);
            console.log('Email type:', typeof rows[0].email);
        }

        await connection.end();
    } catch (err) {
        console.error('Error:', err);
    }
}

checkCustomerSchema();
