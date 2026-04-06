const path = require('path');
require('dotenv').config();
const db = require('./src/config/db');

async function migrate() {
    console.log('🚀 Starting Database Schema Migration for Inventory Module...');

    const migrations = [
        {
            table: 'stock_transactions',
            columns: [
                { name: 'from_location_id', type: 'bigint(20) UNSIGNED', after: 'from_warehouse_id' },
                { name: 'to_location_id', type: 'bigint(20) UNSIGNED', after: 'to_warehouse_id' },
                { name: 'lot_number', type: 'varchar(100)', after: 'quantity' },
                { name: 'batch_number', type: 'varchar(100)', after: 'lot_number' },
                { name: 'serial_number', type: 'varchar(100)', after: 'batch_number' },
                { name: 'expiry_date', type: 'date', after: 'serial_number' }
            ]
        },
        {
            table: 'stock_items',
            columns: [
                { name: 'barcode', type: 'varchar(100)', after: 'cost_price' },
                { name: 'keyword', type: 'varchar(255)', after: 'barcode' },
                { name: 'group_name', type: 'varchar(100)', after: 'keyword' }, // renamed from 'group' because it's a reserved word
                { name: 'class_name', type: 'varchar(100)', after: 'group_name' }, // renamed from 'class' to avoid confusion
                { name: 'serial_number', type: 'varchar(100)', after: 'class_name' },
                { name: 'part_number', type: 'varchar(100)', after: 'serial_number' },
                { name: 'model', type: 'varchar(100)', after: 'part_number' },
                { name: 'make', type: 'varchar(100)', after: 'model' },
                { name: 'minimum_qty', type: 'int(11)', after: 'make' },
                { name: 'maximum_qty', type: 'int(11)', after: 'minimum_qty' },
                { name: 're_order_level', type: 'int(11)', after: 'maximum_qty' },
                { name: 'substitute_stock_number', type: 'varchar(100)', after: 're_order_level' },
                { name: 'enduser', type: 'bigint(20)', after: 'substitute_stock_number' },
                { name: 'created_by', type: 'bigint(20)', after: 'enduser' },
                { name: 'verified_by', type: 'bigint(20)', after: 'created_by' },
                { name: 'approved_by', type: 'bigint(20)', after: 'verified_by' },
                { name: 'updated_by', type: 'bigint(20)', after: 'approved_by' },
                { name: 'stock_item_grade', type: 'varchar(50)', after: 'updated_by' },
                { name: 'stock_item_chem_c', type: 'varchar(50)', after: 'stock_item_grade' },
                { name: 'stock_item_chem_mn', type: 'varchar(50)', after: 'stock_item_chem_c' },
                { name: 'stock_item_mech_ys', type: 'varchar(50)', after: 'stock_item_chem_mn' },
                { name: 'stock_item_mech_ts', type: 'varchar(50)', after: 'stock_item_mech_ys' },
                { name: 'stock_item_mech_el', type: 'varchar(50)', after: 'stock_item_mech_ts' },
                { name: 'stock_item_physical_weight', type: 'decimal(10,2)', after: 'stock_item_mech_el' },
                { name: 'stock_item_physical_width', type: 'varchar(50)', after: 'stock_item_physical_weight' },
                { name: 'stock_item_physical_thickness', type: 'varchar(50)', after: 'stock_item_physical_width' },
                { name: 'stock_item_date_of_mfr', type: 'date', after: 'stock_item_physical_thickness' },
                { name: 'stock_item_date_of_expiry', type: 'date', after: 'stock_item_date_of_mfr' },
                { name: 'stock_item_special_ins', type: 'text', after: 'stock_item_date_of_expiry' },
                { name: 'stock_item_storage_method', type: 'varchar(255)', after: 'stock_item_special_ins' },
                { name: 'stock_item_handling_method', type: 'varchar(255)', after: 'stock_item_storage_method' },
                { name: 'stock_item_inspection_required', type: 'tinyint(1) DEFAULT 0', after: 'stock_item_handling_method' },
                { name: 'deleted_by', type: 'bigint(20)', after: 'stock_item_inspection_required' },
                { name: 'stock_items_status', type: 'tinyint(1) DEFAULT 1', after: 'deleted_by' },
                { name: 'deleted_at', type: 'timestamp NULL DEFAULT NULL', after: 'stock_items_status' },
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

        console.log('\n🎉  Database Schema Migration Complete!');

    } catch (err) {
        console.error('\n❌  Unexpected Error during migration:', err);
    } finally {
        process.exit();
    }
}

migrate();
