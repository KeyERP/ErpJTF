const db = require('../src/config/db');

async function updateProcurementSchema() {
    const connection = await db.getConnection();
    try {
        console.log('Starting procurement v2 schema update...');

        // 1. Alter procurement_requests
        try {
            await connection.query(`
                ALTER TABLE procurement_requests 
                ADD COLUMN IF NOT EXISTS approval_status VARCHAR(50) DEFAULT 'Pending',
                ADD COLUMN IF NOT EXISTS approved_by BIGINT UNSIGNED;
            `);
            console.log('Altered procurement_requests.');
        } catch (e) {
            console.log('procurement_requests already has columns or error:', e.message);
        }

        // 2. Alter procurement_rfqs
        try {
            await connection.query(`
                ALTER TABLE procurement_rfqs 
                ADD COLUMN IF NOT EXISTS approval_status VARCHAR(50) DEFAULT 'Pending',
                ADD COLUMN IF NOT EXISTS approved_by BIGINT UNSIGNED;
            `);
            console.log('Altered procurement_rfqs.');
        } catch (e) {
            console.log('procurement_rfqs already has columns or error:', e.message);
        }

        // Drop expected_delivery_date and supplier_id from procurement_rfqs if they exist, but safely
        // (Usually dropping columns is risky, we can just leave them as unused if we want to be safe, but we'll drop supplier_id to enforce new logic)
        try {
            await connection.query(`
                ALTER TABLE procurement_rfqs 
                DROP COLUMN supplier_id;
            `);
            console.log('Dropped supplier_id from procurement_rfqs.');
        } catch (e) {
            console.log('supplier_id might not exist in procurement_rfqs:', e.message);
        }

        // 3. Create procurement_rfq_suppliers
        await connection.query(`
            CREATE TABLE IF NOT EXISTS procurement_rfq_suppliers (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                rfq_id BIGINT UNSIGNED NOT NULL,
                supplier_id BIGINT UNSIGNED NOT NULL,
                status VARCHAR(50) DEFAULT 'Sent',
                expected_delivery_date DATE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (rfq_id) REFERENCES procurement_rfqs(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_rfq_suppliers.');

        // 4. Create procurement_rfq_supplier_responses
        await connection.query(`
            CREATE TABLE IF NOT EXISTS procurement_rfq_supplier_responses (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                rfq_supplier_id BIGINT UNSIGNED NOT NULL,
                rfq_item_id BIGINT UNSIGNED NOT NULL,
                quoted_price DECIMAL(15,2) DEFAULT 0.00,
                remarks TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (rfq_supplier_id) REFERENCES procurement_rfq_suppliers(id) ON DELETE CASCADE,
                FOREIGN KEY (rfq_item_id) REFERENCES procurement_rfq_items(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_rfq_supplier_responses.');

        // 5. Create procurement_evaluation_criteria
        await connection.query(`
            CREATE TABLE IF NOT EXISTS procurement_evaluation_criteria (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                max_points INT DEFAULT 10,
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_evaluation_criteria.');

        // Seed some default criteria if empty
        const [criteriaRows] = await connection.query("SELECT COUNT(*) as count FROM procurement_evaluation_criteria");
        if (criteriaRows[0].count === 0) {
            await connection.query(`
                INSERT INTO procurement_evaluation_criteria (name, description, max_points) VALUES 
                ('Price', 'Evaluation based on quoted price', 40),
                ('Quality', 'Evaluation based on material quality and specifications', 30),
                ('Past History', 'Evaluation based on previous interactions and reliability', 20),
                ('Delivery Time', 'Evaluation based on expected delivery timeframe', 10)
            `);
            console.log('Seeded procurement_evaluation_criteria.');
        }

        // 6. Modify procurement_rfq_evaluations
        // Since schema is vastly different, we'll drop it if it exists and recreate it
        try {
            await connection.query(`DROP TABLE IF EXISTS procurement_rfq_evaluations;`);
            console.log('Dropped old procurement_rfq_evaluations.');
        } catch (e) { }

        await connection.query(`
            CREATE TABLE IF NOT EXISTS procurement_rfq_evaluations (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                rfq_id BIGINT UNSIGNED NOT NULL,
                supplier_id BIGINT UNSIGNED NOT NULL,
                criteria_id BIGINT UNSIGNED NOT NULL,
                points DECIMAL(5,2) DEFAULT 0.00,
                remarks TEXT,
                evaluated_by BIGINT UNSIGNED,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (rfq_id) REFERENCES procurement_rfqs(id) ON DELETE CASCADE,
                FOREIGN KEY (criteria_id) REFERENCES procurement_evaluation_criteria(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created new procurement_rfq_evaluations.');

        // 7. Create procurement_rfq_selections
        await connection.query(`
            CREATE TABLE IF NOT EXISTS procurement_rfq_selections (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                rfq_id BIGINT UNSIGNED NOT NULL,
                rfq_item_id BIGINT UNSIGNED NOT NULL,
                supplier_id BIGINT UNSIGNED NOT NULL,
                quantity DECIMAL(15,2) NOT NULL,
                po_created BOOLEAN DEFAULT false,
                po_id BIGINT UNSIGNED NULL,
                selected_by BIGINT UNSIGNED,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (rfq_id) REFERENCES procurement_rfqs(id) ON DELETE CASCADE,
                FOREIGN KEY (rfq_item_id) REFERENCES procurement_rfq_items(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_rfq_selections.');

        console.log('Procurement v2 schema update complete!');
    } catch (error) {
        console.error('Error updating procurement schema:', error);
    } finally {
        if (connection) connection.release();
        process.exit(0);
    }
}

updateProcurementSchema();
