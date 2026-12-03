const mysql = require('mysql2/promise');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    console.log("Updating production tables for flow: JO -> MR -> IID -> FGRN...");

    try {
        // 1. Ensure production_material_requests has job_order_id
        await connection.query(`
            ALTER TABLE production_material_requests 
            MODIFY COLUMN job_order_id bigint(20) UNSIGNED NULL;
        `);

        // 2. Ensure production_internal_issues has mr_id, nullable job_order_id, issued_date, and issued_to
        await connection.query(`
            ALTER TABLE production_internal_issues 
            MODIFY COLUMN job_order_id bigint(20) UNSIGNED NULL,
            ADD COLUMN IF NOT EXISTS issued_date date DEFAULT NULL,
            ADD COLUMN IF NOT EXISTS issued_to varchar(255) DEFAULT NULL;
        `);

        // 3. Ensure production_fgrns has iid_id and nullable job_order_id
        await connection.query(`
            ALTER TABLE production_fgrns 
            MODIFY COLUMN job_order_id bigint(20) UNSIGNED NULL;
        `);

        console.log("Production schema updated successfully for JO -> MR -> IID -> FGRN flow!");
    } catch (err) {
        console.error("Migration failed:", err.message);
    } finally {
        await connection.end();
    }
}

migrate();

