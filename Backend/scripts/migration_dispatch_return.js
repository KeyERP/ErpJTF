const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../src/config/db');

async function migrate() {
    try {
        console.log("Running migrations...");
        
        // 1. Add customer_id to dispatch_notes
        try {
            await db.query(`
                ALTER TABLE dispatch_notes 
                ADD COLUMN customer_id BIGINT UNSIGNED NULL AFTER dn_date;
            `);
            console.log("Added customer_id to dispatch_notes table");
        } catch (e) {
            console.log("customer_id might already exist:", e.message);
        }
        
        // 2. Add foreign key constraint to dispatch_notes
        try {
            await db.query(`
                ALTER TABLE dispatch_notes
                ADD CONSTRAINT fk_dn_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL;
            `);
            console.log("Added foreign key constraint fk_dn_customer to dispatch_notes table");
        } catch (e) {
            console.log("Constraint fk_dn_customer might already exist or failed:", e.message);
        }

        // 3. Add returned_qty to dispatch_note_items
        try {
            await db.query(`
                ALTER TABLE dispatch_note_items 
                ADD COLUMN returned_qty DECIMAL(15,2) DEFAULT 0.00 AFTER invoiced_qty;
            `);
            console.log("Added returned_qty to dispatch_note_items table");
        } catch (e) {
            console.log("returned_qty might already exist:", e.message);
        }

        // 4. Create return_notes table
        await db.query(`
            CREATE TABLE IF NOT EXISTS return_notes (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                rn_number VARCHAR(50) UNIQUE NOT NULL,
                rn_date DATE NOT NULL,
                dispatch_note_id BIGINT UNSIGNED NOT NULL,
                warehouse_id BIGINT UNSIGNED NOT NULL,
                customer_id BIGINT UNSIGNED NOT NULL,
                remarks TEXT NULL,
                created_by BIGINT UNSIGNED NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                deleted_at TIMESTAMP NULL DEFAULT NULL,
                deleted_by BIGINT UNSIGNED NULL,
                FOREIGN KEY (dispatch_note_id) REFERENCES dispatch_notes(id) ON DELETE CASCADE,
                FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
                FOREIGN KEY (customer_id) REFERENCES customers(id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
        `);
        console.log("Created/verified return_notes table");

        // 5. Create return_note_items table
        await db.query(`
            CREATE TABLE IF NOT EXISTS return_note_items (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                return_note_id BIGINT UNSIGNED NOT NULL,
                item_id BIGINT UNSIGNED NOT NULL,
                item_name VARCHAR(255) NOT NULL,
                quantity DECIMAL(15,2) NOT NULL,
                uom VARCHAR(50) NULL,
                deleted_at TIMESTAMP NULL DEFAULT NULL,
                FOREIGN KEY (return_note_id) REFERENCES return_notes(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
        `);
        console.log("Created/verified return_note_items table");

        console.log("Migration finished successfully.");
    } catch (err) {
        console.error("Migration failed:", err);
    } finally {
        process.exit();
    }
}

migrate();
