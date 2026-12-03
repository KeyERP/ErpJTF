const mysql = require('mysql2/promise');
require('dotenv').config();

async function updateSupplierSchema() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    try {
        console.log('Connected to MySQL. Checking `suppliers` table columns...');
        const [columns] = await connection.query('DESCRIBE suppliers');
        const colNames = columns.map(c => c.Field);

        if (!colNames.includes('business_organization_type')) {
            console.log('Adding `business_organization_type` column...');
            await connection.query('ALTER TABLE suppliers ADD COLUMN business_organization_type VARCHAR(100) DEFAULT NULL AFTER supplier_name');
            console.log('`business_organization_type` added successfully.');
        } else {
            console.log('`business_organization_type` column already exists.');
        }

        if (!colNames.includes('supply_role')) {
            console.log('Adding `supply_role` column...');
            await connection.query('ALTER TABLE suppliers ADD COLUMN supply_role VARCHAR(100) DEFAULT NULL AFTER supplier_product_type');
            console.log('`supply_role` added successfully.');
        } else {
            console.log('`supply_role` column already exists.');
        }

        console.log('Database migration completed.');
    } catch (err) {
        console.error('Migration failed:', err);
    } finally {
        await connection.end();
    }
}

updateSupplierSchema();
