const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

(async () => {
    const tables = [
        'bill_types',
        'customer_payment_updates',
        'credit_notes',
        'customer_credit_limit_logs',
        'invoice',
        'invoice_items'
    ];

    let connection;
    try {
        console.log("Connecting to database...");
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db',
            port: Number(process.env.DB_PORT || 3306),
        });

        console.log("Connected to DB. Checking columns for Sales tables...");

        for (const table of tables) {
            console.log(`\nChecking table: ${table}`);
            try {
                const [columns] = await connection.query(`DESCRIBE \`${table}\``);
                const columnNames = columns.map(c => c.Field);

                const columnsToAdd = [
                    { name: 'deleted_at', sql: 'ADD COLUMN deleted_at DATETIME NULL DEFAULT NULL' },
                    { name: 'is_active', sql: 'ADD COLUMN is_active BOOLEAN DEFAULT 1' },
                    { name: 'updated_by', sql: 'ADD COLUMN updated_by INT NULL' },
                    { name: 'deleted_by', sql: 'ADD COLUMN deleted_by INT NULL' }
                ];

                for (const col of columnsToAdd) {
                    if (!columnNames.includes(col.name)) {
                        console.log(`Adding ${col.name} to ${table}...`);
                        await connection.query(`ALTER TABLE \`${table}\` ${col.sql}`);
                        console.log(`Done.`);
                    } else {
                        console.log(`${col.name} already exists in ${table}.`);
                    }
                }

            } catch (e) {
                console.log(`Error processing ${table}: ${e.message}`);
            }
        }

        console.log("\nDatabase schema update completed successfully.");

    } catch (err) {
        console.error('Connection failed:', err.message);
    } finally {
        if (connection) await connection.end();
    }
})();
