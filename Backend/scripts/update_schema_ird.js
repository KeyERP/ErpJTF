const mysql = require('mysql2/promise');
require('dotenv').config({ path: './.env' }); // Correct path for Backend root execution

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
};

async function updateSchema() {
    console.log("Starting Schema Update for IRD Compliance...");
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log("Connected to Database.");

        // Helper to add column if not exists
        const addColumn = async (table, column, definition) => {
            try {
                const [rows] = await connection.query(`SHOW COLUMNS FROM \`${table}\` LIKE '${column}'`);
                if (rows.length === 0) {
                    await connection.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
                    console.log(`[ok] Added column '${column}' to '${table}'`);
                } else {
                    console.log(`[skip] Column '${column}' already exists in '${table}'`);
                }
            } catch (err) {
                console.error(`[error] Failed to check/add column '${column}' to '${table}':`, err.message);
            }
        };

        // --- CUSTOMERS ---
        await addColumn('customers', 'tin_number', 'VARCHAR(50) DEFAULT NULL');

        // --- INVOICE ---
        await addColumn('invoice', 'invoice_type', "VARCHAR(50) DEFAULT 'Non-Tax Invoice'");
        await addColumn('invoice', 'supplier_tin', 'VARCHAR(50) DEFAULT NULL');
        await addColumn('invoice', 'purchaser_tin', 'VARCHAR(50) DEFAULT NULL');
        await addColumn('invoice', 'place_of_supply', 'VARCHAR(100) DEFAULT NULL');
        await addColumn('invoice', 'date_of_delivery', 'DATE DEFAULT NULL');
        await addColumn('invoice', 'payment_mode', 'VARCHAR(50) DEFAULT NULL');
        await addColumn('invoice', 'amount_in_words', 'VARCHAR(500) DEFAULT NULL');

        // Ensure standard value fields exist (assuming they might, but checking/adding just in case)
        await addColumn('invoice', 'vat_amount', 'DECIMAL(15,2) DEFAULT 0.00');
        await addColumn('invoice', 'total_amount', 'DECIMAL(15,2) DEFAULT 0.00'); // Excl VAT
        await addColumn('invoice', 'grand_total', 'DECIMAL(15,2) DEFAULT 0.00'); // Incl VAT

        console.log("Schema Update Completed Successfully.");

    } catch (err) {
        console.error("Schema Update Failed:", err);
    } finally {
        if (connection) await connection.end();
    }
}

updateSchema();
