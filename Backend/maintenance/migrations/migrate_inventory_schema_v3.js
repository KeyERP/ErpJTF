const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../../src/config/db');

async function migrate() {
    console.log('🚀 Starting GRN Module Schema Migration (Repair & Cleanup)...');

    try {
        // 1. Repair grn_items
        console.log('\n📦 Checking table: grn_items');
        const [existingCols] = await db.query('SHOW COLUMNS FROM `grn_items`');
        const colNames = existingCols.map(c => c.Field.toLowerCase());

        const missingCols = [
            { name: 'lot_number', type: 'varchar(100)', after: 'total_price' },
            { name: 'batch_number', type: 'varchar(100)', after: 'lot_number' },
            { name: 'serial_number', type: 'varchar(100)', after: 'batch_number' },
            { name: 'expiry_date', type: 'date', after: 'serial_number' },
            { name: 'location_id', type: 'bigint(20) UNSIGNED', after: 'expiry_date' }
        ];

        for (const col of missingCols) {
            if (!colNames.includes(col.name)) {
                console.log(`➕  Adding column: ${col.name}`);
                await db.query(`ALTER TABLE \`grn_items\` ADD COLUMN \`${col.name}\` ${col.type} AFTER \`${col.after}\``);
            } else {
                console.log(`⏩  Column already exists: ${col.name}`);
            }
        }

        // 2. Cleanup orphaned tables from previous repair attempt
        const orphanedTables = ['inventory_grn', 'inventory_grn_items'];
        for (const table of orphanedTables) {
            console.log(`\n🧹 Checking for orphaned table: ${table}`);
            try {
                await db.query(`DROP TABLE IF EXISTS \`${table}\``);
                console.log(`✅  Dropped: ${table}`);
            } catch (e) {
                console.log(`⏩  Table ${table} not found or already removed.`);
            }
        }

        console.log('\n🎉  GRN Module Schema Migration Complete!');

    } catch (err) {
        console.error('\n❌  Error during migration:', err);
    } finally {
        process.exit();
    }
}

migrate();
