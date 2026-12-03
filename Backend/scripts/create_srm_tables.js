const db = require('../src/config/db');

async function createSRMTables() {
    console.log('🚀 Starting SRM table creation...');

    const tables = [
        // 1. srm_supply_requests
        `CREATE TABLE IF NOT EXISTS srm_supply_requests (
            id INT(11) NOT NULL AUTO_INCREMENT,
            request_number VARCHAR(50) NOT NULL DEFAULT '',
            supplier_id INT(11) NOT NULL,
            date_needed DATE NOT NULL,
            priority VARCHAR(20) DEFAULT 'Normal',
            status VARCHAR(20) DEFAULT 'Submitted',
            remarks TEXT,
            total_amount DECIMAL(15,2) DEFAULT 0,
            created_by INT(11) DEFAULT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_by INT(11) DEFAULT NULL,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            deleted_by INT(11) DEFAULT NULL,
            deleted_at DATETIME DEFAULT NULL,
            is_active TINYINT(1) DEFAULT 1,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        // 2. srm_request_items
        `CREATE TABLE IF NOT EXISTS srm_request_items (
            id INT(11) NOT NULL AUTO_INCREMENT,
            request_id INT(11) NOT NULL,
            item_id INT(11) NOT NULL,
            quantity DECIMAL(15,2) NOT NULL,
            uom VARCHAR(50),
            quoted_price DECIMAL(15,2) DEFAULT 0,
            final_price DECIMAL(15,2) DEFAULT 0,
            description TEXT,
            PRIMARY KEY (id),
            KEY idx_request_id (request_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        // 3. srm_catalog_items
        `CREATE TABLE IF NOT EXISTS srm_catalog_items (
            id INT(11) NOT NULL AUTO_INCREMENT,
            supplier_id INT(11) NOT NULL,
            item_id INT(11) NOT NULL,
            show_price TINYINT(1) DEFAULT 1,
            show_qty TINYINT(1) DEFAULT 1,
            override_qty_default INT DEFAULT NULL,
            price DECIMAL(15,2) DEFAULT NULL,
            is_active TINYINT(1) DEFAULT 1,
            PRIMARY KEY (id),
            UNIQUE KEY uq_catalog_item_supplier (item_id, supplier_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

        // 4. srm_rules
        `CREATE TABLE IF NOT EXISTS srm_rules (
            id INT(11) NOT NULL AUTO_INCREMENT,
            supplier_id INT(11) DEFAULT NULL,
            item_category_id INT(11) DEFAULT NULL,
            discount_percent DECIMAL(5,2) DEFAULT 0,
            markup_percent DECIMAL(5,2) DEFAULT 0,
            is_active TINYINT(1) DEFAULT 1,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
    ];

    for (const sql of tables) {
        try {
            await db.query(sql);
            console.log(`✅ Table created/exists: ${sql.split(' ')[5]}`);
        } catch (err) {
            console.error(`❌ Error creating table:`, err.message);
        }
    }

    console.log('🎉 SRM table creation complete!');
    process.exit(0);
}

createSRMTables().catch(err => {
    console.error('❌ Script failed:', err);
    process.exit(1);
});
