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
        console.log("Checking and altering delivery_order_items_detail...");
        const [columns] = await connection.query("SHOW COLUMNS FROM delivery_order_items_detail LIKE 'ordered_quantity'");
        if (columns.length === 0) {
            await connection.query("ALTER TABLE delivery_order_items_detail ADD COLUMN ordered_quantity DECIMAL(15,2) DEFAULT 0.00");
            console.log("SUCCESS: Column 'ordered_quantity' added to 'delivery_order_items_detail'");
        } else {
            console.log("INFO: Column 'ordered_quantity' already exists in 'delivery_order_items_detail'");
        }
    } catch (err) {
        console.error("ERROR running migration:", err);
    } finally {
        await connection.end();
    }
}

run();
