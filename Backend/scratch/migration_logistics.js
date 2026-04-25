const mysql = require('mysql2/promise');
require('dotenv').config({ path: '../.env' });

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db',
        port: Number(process.env.DB_PORT || 3306)
    });

    console.log("Connected to DB for migration...");

    try {
        // 1. Add delivered_qty to balance_order_items
        const [boCols] = await connection.query("SHOW COLUMNS FROM balance_order_items LIKE 'delivered_qty'");
        if (boCols.length === 0) {
            await connection.query("ALTER TABLE balance_order_items ADD COLUMN delivered_qty DECIMAL(15,2) DEFAULT 0.00 AFTER quantity");
            console.log("Added delivered_qty to balance_order_items");
        }

        // 2. Add warehouse_id to material_returns
        const [mrCols] = await connection.query("SHOW COLUMNS FROM material_returns LIKE 'warehouse_id'");
        if (mrCols.length === 0) {
            await connection.query("ALTER TABLE material_returns ADD COLUMN warehouse_id INT NULL AFTER customer_id");
            console.log("Added warehouse_id to material_returns");
        }

        // 3. Add balance_order_id to delivery_orders
        const [doCols] = await connection.query("SHOW COLUMNS FROM delivery_orders LIKE 'balance_order_id'");
        if (doCols.length === 0) {
            await connection.query("ALTER TABLE delivery_orders ADD COLUMN balance_order_id INT NULL AFTER invoice_id");
            console.log("Added balance_order_id to delivery_orders");
        }

        // 4. Add balance_order_item_id to delivery_order_items_detail
        const [doiCols] = await connection.query("SHOW COLUMNS FROM delivery_order_items_detail LIKE 'balance_order_item_id'");
        if (doiCols.length === 0) {
            await connection.query("ALTER TABLE delivery_order_items_detail ADD COLUMN balance_order_item_id INT NULL AFTER invoice_item_id");
            console.log("Added balance_order_item_id to delivery_order_items_detail");
        }

        console.log("Migration completed successfully!");
    } catch (err) {
        console.error("Migration failed:", err);
    } finally {
        await connection.end();
    }
}

migrate();
