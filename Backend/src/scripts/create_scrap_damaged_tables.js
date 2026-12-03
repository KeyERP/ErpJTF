const db = require('../config/db');

async function createTables() {
    console.log("Checking and creating scrap and damaged goods tables...");
    
    await db.query(`
        CREATE TABLE IF NOT EXISTS production_scraps (
            id INT AUTO_INCREMENT PRIMARY KEY,
            scrap_number VARCHAR(50) NOT NULL UNIQUE,
            source_type ENUM('STOCK_CONVERSION', 'PRODUCTION') NOT NULL DEFAULT 'STOCK_CONVERSION',
            stock_conversion_id INT NULL,
            conversion_number VARCHAR(50) NULL,
            job_order_id INT NULL,
            jo_number VARCHAR(50) NULL,
            batch_no VARCHAR(100) NULL,
            source_reference VARCHAR(100) NULL,
            item_id INT NULL,
            item_description VARCHAR(255) NULL,
            scrap_type VARCHAR(100) NOT NULL DEFAULT 'Side Trimming',
            scrap_weight DECIMAL(12, 3) NOT NULL DEFAULT 0.000,
            uom VARCHAR(20) NOT NULL DEFAULT 'Kg',
            warehouse_id INT NULL,
            scrap_date DATE NOT NULL,
            disposition VARCHAR(100) DEFAULT 'Recycle / Resell',
            recorded_by INT NULL,
            remarks TEXT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_source_type (source_type),
            INDEX idx_stock_conversion (stock_conversion_id),
            INDEX idx_job_order (job_order_id),
            INDEX idx_scrap_date (scrap_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await db.query(`
        CREATE TABLE IF NOT EXISTS production_damaged_goods (
            id INT AUTO_INCREMENT PRIMARY KEY,
            damage_number VARCHAR(50) NOT NULL UNIQUE,
            job_order_id INT NULL,
            jo_number VARCHAR(50) NOT NULL,
            batch_no VARCHAR(100) NOT NULL,
            item_id INT NULL,
            item_description VARCHAR(255) NULL,
            serial_no VARCHAR(100) NULL,
            damaged_qty DECIMAL(12, 2) NOT NULL DEFAULT 1.00,
            damaged_weight DECIMAL(12, 3) NULL,
            uom VARCHAR(20) NOT NULL DEFAULT 'Pcs',
            damage_reason VARCHAR(255) NOT NULL,
            action_taken VARCHAR(100) NOT NULL DEFAULT 'Quarantine',
            warehouse_id INT NULL,
            damage_date DATE NOT NULL,
            reported_by INT NULL,
            remarks TEXT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_jo_number (jo_number),
            INDEX idx_batch_no (batch_no),
            INDEX idx_damage_date (damage_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    console.log("✅ production_scraps and production_damaged_goods tables verified/created successfully!");
}

if (require.main === module) {
    createTables()
        .then(() => process.exit(0))
        .catch(err => {
            console.error("Migration error:", err);
            process.exit(1);
        });
}

module.exports = createTables;
