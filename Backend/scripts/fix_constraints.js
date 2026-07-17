const mysql = require('mysql2/promise');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    console.log("Fixing module constraints for cross-module integration...");

    try {
        // 1. Fix Production Material Requests
        console.log("Updating production_material_requests table...");
        await connection.query(`
            ALTER TABLE production_material_requests 
            MODIFY COLUMN job_order_id bigint(20) unsigned NULL;
        `);
        console.log("job_order_id is now nullable.");

        // 2. Fix SRM Requests
        console.log("Updating srm2_requests table...");
        await connection.query(`
            ALTER TABLE srm2_requests 
            MODIFY COLUMN supplier_id bigint(20) unsigned NULL;
        `);
        console.log("supplier_id is now nullable.");

        console.log("Constraints updated successfully!");
    } catch (err) {
        console.error("Migration failed:", err.message);
    } finally {
        await connection.end();
    }
}

migrate();


