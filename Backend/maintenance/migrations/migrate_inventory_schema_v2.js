const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../../src/config/db');

async function migrate() {
    console.log('🚀 Starting FINAL Database Schema Migration (Balances & Warehouses)...');

    const migrations = [
        {
            table: 'stock_balances',
            columns: [
                { name: 'lot_number', type: 'varchar(100)', after: 'location_id' },
                { name: 'batch_number', type: 'varchar(100)', after: 'lot_number' },
                { name: 'serial_number', type: 'varchar(100)', after: 'batch_number' },
                { name: 'expiry_date', type: 'date', after: 'serial_number' },
                { name: 'qty_on_hand', type: 'decimal(15,2) DEFAULT 0.00', after: 'expiry_date' },
                { name: 'qty_reserved', type: 'decimal(15,2) DEFAULT 0.00', after: 'qty_on_hand' },
                { name: 'created_by', type: 'bigint(20) UNSIGNED', after: 'qty_reserved' },
                { name: 'updated_by', type: 'bigint(20) UNSIGNED', after: 'created_by' },
                { name: 'deleted_by', type: 'bigint(20) UNSIGNED', after: 'updated_by' },
                { name: 'deleted_at', type: 'timestamp NULL DEFAULT NULL', after: 'deleted_by' }
            ]
        },
        {
            table: 'warehouses',
            columns: [
                { name: 'warehouse_code', type: 'varchar(50)', after: 'id' },
                { name: 'warehouse_name', type: 'varchar(255)', after: 'warehouse_code' },
                { name: 'description', type: 'text', after: 'warehouse_name' },
                { name: 'warehouse_height', type: 'decimal(10,2)', after: 'description' },
                { name: 'warehouse_width', type: 'decimal(10,2)', after: 'warehouse_height' },
                { name: 'warehouse_length', type: 'decimal(10,2)', after: 'warehouse_width' },
                { name: 'warehouse_floor_area', type: 'decimal(12,2)', after: 'warehouse_length' },
                { name: 'warehouse_status', type: 'tinyint(4) DEFAULT 1', after: 'warehouse_floor_area' },
                { name: 'created_by', type: 'bigint(20) UNSIGNED', after: 'warehouse_status' },
                { name: 'updated_by', type: 'bigint(20) UNSIGNED', after: 'created_by' },
                { name: 'deleted_by', type: 'bigint(20) UNSIGNED', after: 'updated_by' },
                { name: 'deleted_at', type: 'timestamp NULL DEFAULT NULL', after: 'deleted_by' },
                { name: 'is_active', type: 'tinyint(1) DEFAULT 1', after: 'updated_at' }
            ]
        }
    ];

    try {
        for (const m of migrations) {
            console.log(`\n📦 Checking table: ${m.table}`);
            
            // Get existing columns
            const [existingRows] = await db.query(`SHOW COLUMNS FROM \`${m.table}\``);
            const existingColumns = existingRows.map(r => r.Field.toLowerCase());

            for (const col of m.columns) {
                if (existingColumns.includes(col.name.toLowerCase())) {
                    console.log(`⏩  Column already exists: ${col.name}`);
                } else {
                    console.log(`➕  Adding column: ${col.name} (${col.type})`);
                    try {
                        const query = `ALTER TABLE \`${m.table}\` ADD COLUMN \`${col.name}\` ${col.type} ${col.after ? `AFTER \`${col.after}\`` : ''}`;
                        await db.query(query);
                        console.log(`✅  Added: ${col.name}`);
                    } catch (err) {
                        console.error(`❌  Failed to add column ${col.name}: ${err.message}`);
                    }
                }
            }
        }

        console.log('\n🎉  Final Database Schema Migration Complete!');

    } catch (err) {
        console.error('\n❌  Unexpected Error during migration:', err);
    } finally {
        process.exit();
    }
}

migrate();
