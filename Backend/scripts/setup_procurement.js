const db = require('../src/config/db');

async function setupProcurementSchema() {
    try {
        console.log('Creating procurement module tables...');

        await db.query(`
            CREATE TABLE IF NOT EXISTS procurement_requests (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                pr_number VARCHAR(50) NOT NULL UNIQUE,
                pr_date DATE NOT NULL,
                justification TEXT,
                status VARCHAR(50) DEFAULT 'Draft',
                created_by BIGINT UNSIGNED,
                updated_by BIGINT UNSIGNED,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                deleted_at TIMESTAMP NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_requests table.');

        await db.query(`
            CREATE TABLE IF NOT EXISTS procurement_request_items (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                pr_id BIGINT UNSIGNED NOT NULL,
                stock_item_id BIGINT UNSIGNED NOT NULL,
                description TEXT,
                uom VARCHAR(50),
                quantity DECIMAL(15,2) NOT NULL,
                mrf_numbers TEXT,
                demand_forecast_numbers TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (pr_id) REFERENCES procurement_requests(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_request_items table.');

        await db.query(`
            CREATE TABLE IF NOT EXISTS procurement_rfqs (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                rfq_number VARCHAR(50) NOT NULL UNIQUE,
                rfq_date DATE NOT NULL,
                pr_id BIGINT UNSIGNED NOT NULL,
                supplier_id BIGINT UNSIGNED NOT NULL,
                status VARCHAR(50) DEFAULT 'Draft',
                expected_delivery_date DATE,
                created_by BIGINT UNSIGNED,
                updated_by BIGINT UNSIGNED,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (pr_id) REFERENCES procurement_requests(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_rfqs table.');

        await db.query(`
            CREATE TABLE IF NOT EXISTS procurement_rfq_items (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                rfq_id BIGINT UNSIGNED NOT NULL,
                stock_item_id BIGINT UNSIGNED NOT NULL,
                description TEXT,
                uom VARCHAR(50),
                quantity DECIMAL(15,2) NOT NULL,
                quoted_price DECIMAL(15,2) DEFAULT 0.00,
                remarks TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (rfq_id) REFERENCES procurement_rfqs(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_rfq_items table.');

        await db.query(`
            CREATE TABLE IF NOT EXISTS procurement_rfq_evaluations (
                id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                rfq_id BIGINT UNSIGNED NOT NULL,
                evaluation_date DATE NOT NULL,
                remarks TEXT,
                is_selected BOOLEAN DEFAULT false,
                evaluated_by BIGINT UNSIGNED,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (rfq_id) REFERENCES procurement_rfqs(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('Created procurement_rfq_evaluations table.');

        console.log('Procurement schema setup complete!');
        process.exit(0);
    } catch (error) {
        console.error('Error creating procurement schema:', error);
        process.exit(1);
    }
}

setupProcurementSchema();
