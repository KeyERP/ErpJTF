const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../src/config/db');

async function run() {
    try {
        console.log("Dropping customer_id from dispatch_notes and modifying return_notes...");
        
        // 1. Drop foreign key in dispatch_notes if exists
        try {
            await db.query(`ALTER TABLE dispatch_notes DROP FOREIGN KEY fk_dn_customer;`);
            console.log("Dropped fk_dn_customer foreign key");
        } catch (e) {
            console.log("Failed to drop fk_dn_customer:", e.message);
        }

        // 2. Drop customer_id column in dispatch_notes
        try {
            await db.query(`ALTER TABLE dispatch_notes DROP COLUMN customer_id;`);
            console.log("Dropped customer_id column from dispatch_notes");
        } catch (e) {
            console.log("Failed to drop customer_id column:", e.message);
        }

        // 3. Drop foreign keys/columns in return_notes if they refer to customer_id
        try {
            // Find foreign key constraint name for customer_id on return_notes
            const [constraints] = await db.query(`
                SELECT CONSTRAINT_NAME 
                FROM information_schema.KEY_COLUMN_USAGE 
                WHERE TABLE_SCHEMA = DATABASE() 
                  AND TABLE_NAME = 'return_notes' 
                  AND COLUMN_NAME = 'customer_id'
            `);
            for (const row of constraints) {
                await db.query(`ALTER TABLE return_notes DROP FOREIGN KEY ${row.CONSTRAINT_NAME};`);
                console.log(`Dropped constraint ${row.CONSTRAINT_NAME} from return_notes`);
            }
        } catch (e) {
            console.log("Failed to drop customer foreign keys from return_notes:", e.message);
        }

        // 4. Drop customer_id column in return_notes
        try {
            await db.query(`ALTER TABLE return_notes DROP COLUMN customer_id;`);
            console.log("Dropped customer_id column from return_notes");
        } catch (e) {
            console.log("Failed to drop customer_id column from return_notes:", e.message);
        }

        // 5. Add employee_id to return_notes
        try {
            await db.query(`
                ALTER TABLE return_notes 
                ADD COLUMN employee_id BIGINT UNSIGNED NULL AFTER rn_date;
            `);
            console.log("Added employee_id column to return_notes");
            await db.query(`
                ALTER TABLE return_notes
                ADD CONSTRAINT fk_rn_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;
            `);
            console.log("Added foreign key constraint fk_rn_employee to return_notes");
        } catch (e) {
            console.log("Failed to add employee_id or constraint to return_notes:", e.message);
        }

        console.log("Clean up finished successfully.");
    } catch (err) {
        console.error("Clean up failed:", err);
    } finally {
        process.exit();
    }
}

run();
