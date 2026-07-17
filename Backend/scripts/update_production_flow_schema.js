const mysql = require('mysql2/promise');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'vis_erp_db'
    });

    console.log("Updating production tables to support the new flow: MR -> IID -> JO -> FGRN...");

    try {
        // 1. Make job_order_id nullable in Material Requests
        await connection.query(`
            ALTER TABLE production_material_requests 
            MODIFY COLUMN job_order_id bigint(20) UNSIGNED NULL;
        `);
        console.log("production_material_requests.job_order_id is now nullable.");

        // 2. Make job_order_id nullable in Internal Issues
        await connection.query(`
            ALTER TABLE production_internal_issues 
            MODIFY COLUMN job_order_id bigint(20) UNSIGNED NULL;
        `);
        console.log("production_internal_issues.job_order_id is now nullable.");

        // 3. Add iid_id and mr_id to Job Orders
        await connection.query(`
            ALTER TABLE production_job_orders 
            ADD COLUMN IF NOT EXISTS iid_id bigint(20) UNSIGNED NULL,
            ADD COLUMN IF NOT EXISTS mr_id bigint(20) UNSIGNED NULL,
            ADD CONSTRAINT fk_jo_iid FOREIGN KEY (iid_id) REFERENCES production_internal_issues(id),
            ADD CONSTRAINT fk_jo_mr FOREIGN KEY (mr_id) REFERENCES production_material_requests(id);
        `);
        console.log("iid_id and mr_id columns added to production_job_orders.");

        console.log("Production schema updated successfully!");
    } catch (err) {
        console.error("Migration failed:", err.message);
    } finally {
        await connection.end();
    }
}

migrate();
