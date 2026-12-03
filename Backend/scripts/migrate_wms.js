const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function migrate() {
    console.log("Connecting to Database at", process.env.DB_HOST);
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db',
        port: Number(process.env.DB_PORT || 3306),
    });

    console.log("Running migrations for Warehouse Management System (WMS)...");

    try {
        // 1. Alter warehouses table
        console.log("Altering warehouses table...");
        await connection.query(`
            ALTER TABLE warehouses 
            ADD COLUMN IF NOT EXISTS w_code VARCHAR(10) NULL UNIQUE,
            ADD COLUMN IF NOT EXISTS warehouse_layout VARCHAR(100) NULL,
            ADD COLUMN IF NOT EXISTS no_of_bays INT DEFAULT 0,
            ADD COLUMN IF NOT EXISTS no_of_rows INT DEFAULT 0,
            ADD COLUMN IF NOT EXISTS no_of_racks INT DEFAULT 0,
            ADD COLUMN IF NOT EXISTS no_of_shelves INT DEFAULT 0;
        `);
        console.log("Warehouses table updated successfully.");

        // 2. Alter locations table
        console.log("Altering locations table...");
        await connection.query(`
            ALTER TABLE locations 
            ADD COLUMN IF NOT EXISTS bay_code VARCHAR(10) NULL,
            ADD COLUMN IF NOT EXISTS row_code VARCHAR(10) NULL,
            ADD COLUMN IF NOT EXISTS rack_code VARCHAR(10) NULL,
            ADD COLUMN IF NOT EXISTS shelf_code VARCHAR(10) NULL;
        `);
        console.log("Locations table updated successfully.");

        // 3. Alter stock_adjustment_items table
        console.log("Altering stock_adjustment_items table...");
        await connection.query(`
            ALTER TABLE stock_adjustment_items 
            ADD COLUMN IF NOT EXISTS location_id BIGINT(20) UNSIGNED NULL,
            ADD COLUMN IF NOT EXISTS lot_number VARCHAR(100) NULL,
            ADD COLUMN IF NOT EXISTS serial_number VARCHAR(100) NULL;
        `);
        console.log("Stock adjustment items table updated successfully.");

        console.log("WMS Schema migrations completed successfully! 🎉");
    } catch (err) {
        console.error("Migration failed:", err.message);
        process.exit(1);
    } finally {
        await connection.end();
    }
}

migrate();
