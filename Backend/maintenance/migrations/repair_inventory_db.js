const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../../src/config/db');

async function repair() {
    console.log('🚀 Starting Switch-Engine Database Repair (Workaround)...');

    const tables = [
        'locations',
        'inventory_issues',
        'inventory_issue_items'
    ];

    for (const table of tables) {
        console.log(`\n🔨 Processing: ${table}`);
        try {
            // First attempt to drop
            await db.query(`DROP TABLE IF EXISTS \`${table}\``);
            
            // Try creating as MyISAM (bypasses InnoDB tablespace checks)
            console.log(`🏗️  Attempting creation as MyISAM...`);
            await db.query(`CREATE TABLE \`${table}\` (id int primary key auto_increment) ENGINE=MyISAM`);
            
            // Drop it now (this should clear the metadata)
            console.log(`🗑️  Dropping MyISAM placeholder...`);
            await db.query(`DROP TABLE \`${table}\``);
            
            // Finally, create as InnoDB with full schema
            console.log(`🏗️  Recreating as InnoDB with full schema...`);
            if (table === 'locations') {
                await db.query(`
                    CREATE TABLE \`locations\` (
                        \`id\` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
                        \`warehouse_id\` bigint(20) UNSIGNED NOT NULL,
                        \`location_code\` varchar(50) NOT NULL,
                        \`location_name\` varchar(100) DEFAULT NULL,
                        \`is_active\` tinyint(1) DEFAULT 1,
                        \`created_at\` timestamp NOT NULL DEFAULT current_timestamp(),
                        \`updated_at\` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                        PRIMARY KEY (\`id\`)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
                `);
            } else if (table === 'inventory_issues') {
                await db.query(`
                    CREATE TABLE \`inventory_issues\` (
                        \`id\` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
                        \`issue_number\` varchar(50) NOT NULL,
                        \`issue_date\` date NOT NULL,
                        \`warehouse_id\` bigint(20) UNSIGNED DEFAULT NULL,
                        \`to_department_id\` bigint(20) UNSIGNED DEFAULT NULL,
                        \`to_customer_id\` bigint(20) UNSIGNED DEFAULT NULL,
                        \`issue_type\` varchar(50) DEFAULT 'INTERNAL',
                        \`status\` tinyint(4) DEFAULT 1,
                        \`created_by\` bigint(20) UNSIGNED DEFAULT NULL,
                        \`updated_by\` bigint(20) UNSIGNED DEFAULT NULL,
                        \`created_at\` timestamp NOT NULL DEFAULT current_timestamp(),
                        \`updated_at\` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                        PRIMARY KEY (\`id\`)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
                `);
            } else if (table === 'inventory_issue_items') {
                await db.query(`
                    CREATE TABLE \`inventory_issue_items\` (
                        \`id\` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
                        \`issue_id\` bigint(20) UNSIGNED NOT NULL,
                        \`item_id\` bigint(20) UNSIGNED NOT NULL,
                        \`quantity\` decimal(15,2) NOT NULL,
                        \`uom\` varchar(50) DEFAULT NULL,
                        \`lot_number\` varchar(100) DEFAULT NULL,
                        \`serial_number\` varchar(100) DEFAULT NULL,
                        \`location_id\` bigint(20) UNSIGNED DEFAULT NULL,
                        PRIMARY KEY (\`id\`)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
                `);
            }
            console.log(`✅  Successfully fixed: ${table}`);
        } catch (err) {
            console.error(`❌  Failed to fix ${table}: ${err.message}`);
        }
    }

    // Insert sample data
    try {
        console.log('\n📥  Inserting sample data for locations...');
        await db.query(`
            INSERT IGNORE INTO locations (location_code, location_name, warehouse_id, is_active) VALUES
            ('LOC-A1', 'Zone A - Rack 1', 1, 1),
            ('LOC-A2', 'Zone A - Rack 2', 1, 1),
            ('LOC-B1', 'Zone B - Overflow', 2, 1);
        `);
        console.log('✅  Inserted: Sample locations');
    } catch (err) {
        console.error('❌ Insert failed:', err.message);
    }

    process.exit();
}

repair();
