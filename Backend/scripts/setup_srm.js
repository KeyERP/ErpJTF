require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

async function setupSRMTables() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        multipleStatements: true
    });

    console.log('✅ Connected to MySQL at', process.env.DB_HOST);

    const statements = [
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
        )`,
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
            PRIMARY KEY (id)
        )`,
        // 3. srm_catalog_items (with unique key)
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
        )`,
        // 4. srm_rules
        `CREATE TABLE IF NOT EXISTS srm_rules (
            id INT(11) NOT NULL AUTO_INCREMENT,
            supplier_id INT(11) DEFAULT NULL,
            item_category_id INT(11) DEFAULT NULL,
            discount_percent DECIMAL(5,2) DEFAULT 0,
            markup_percent DECIMAL(5,2) DEFAULT 0,
            is_active TINYINT(1) DEFAULT 1,
            PRIMARY KEY (id)
        )`,
        // 5. Add missing columns if tables already existed
        `ALTER TABLE srm_supply_requests ADD COLUMN IF NOT EXISTS total_amount DECIMAL(15,2) DEFAULT 0`,
        `ALTER TABLE srm_request_items ADD COLUMN IF NOT EXISTS quoted_price DECIMAL(15,2) DEFAULT 0`,
        `ALTER TABLE srm_request_items ADD COLUMN IF NOT EXISTS final_price DECIMAL(15,2) DEFAULT 0`,
    ];

    for (const sql of statements) {
        try {
            await db.execute(sql);
            console.log('✅', sql.trim().split('\n')[0].substring(0, 60));
        } catch (err) {
            if (err.code === 'ER_DUP_KEYNAME' || err.message.includes('Duplicate key name')) {
                console.log('⚠️  Unique key already exists (OK)');
            } else {
                console.warn('⚠️ ', err.message);
            }
        }
    }

    // Try adding unique key if not present
    try {
        await db.execute(`ALTER TABLE srm_catalog_items ADD UNIQUE KEY uq_catalog_item_supplier (item_id, supplier_id)`);
        console.log('✅ Unique key added to srm_catalog_items');
    } catch (err) {
        console.log('⚠️  Unique key on srm_catalog_items already exists (OK)');
    }

    await db.end();
    console.log('\n🎉 SRM tables setup complete!');
}

setupSRMTables().catch(err => {
    console.error('❌ Setup failed:', err.message);
    process.exit(1);
});
