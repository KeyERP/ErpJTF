const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function run() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        console.log("Checking and altering sales_orders table...");
        const [columns] = await connection.query("SHOW COLUMNS FROM sales_orders LIKE 'so_date'");
        if (columns.length === 0) {
            await connection.query("ALTER TABLE sales_orders ADD COLUMN so_date DATE NULL AFTER customer_id");
            console.log("SUCCESS: Column 'so_date' added to 'sales_orders'");
        } else {
            console.log("INFO: Column 'so_date' already exists in 'sales_orders'");
        }
    } catch (err) {
        console.error("ERROR running migration:", err);
    } finally {
        await connection.end();
    }
}

run();
