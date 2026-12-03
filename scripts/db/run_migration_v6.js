/**
 * VIS ERP - Migration Script Runner (v6)
 *
 * Safe & Idempotent script to apply Migration v6 onto friend's database:
 * 1. Adds logistics columns (`transfer_date`, `remarks`, `lorry_number`, `lorry_size`, `driver_name`, `batch_number`)
 *    to `stock_transfers` if not exists.
 * 2. Adds (`batch_number`, `lot_number`, `serial_number`, `from_location_id`, `to_location_id`)
 *    to `stock_transfer_items` if not exists.
 *
 * Usage:
 *   node scripts/db/run_migration_v6.js
 */

const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', 'Backend', '.env') });

async function runMigration() {
    let connection;
    try {
        console.log('🔌 Connecting to MySQL database...');
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db',
            port: process.env.DB_PORT || 3306,
            multipleStatements: true,
        });

        console.log(` Connected to: ${process.env.DB_NAME || 'vis_erp_db'} on ${process.env.DB_HOST || 'localhost'}\n`);
        console.log('🚀 Running Migration v6...\n');

        // Check column helper
        async function columnExists(tableName, columnName) {
            const [rows] = await connection.query(
                `SELECT COLUMN_NAME 
                 FROM INFORMATION_SCHEMA.COLUMNS 
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
                [tableName, columnName]
            );
            return rows.length > 0;
        }

        // 1. Columns for `stock_transfers`
        const transferCols = [
            { name: 'transfer_date', def: 'date DEFAULT NULL AFTER `updated_at`' },
            { name: 'remarks', def: 'text DEFAULT NULL AFTER `transfer_date`' },
            { name: 'lorry_number', def: 'varchar(100) DEFAULT NULL AFTER `remarks`' },
            { name: 'lorry_size', def: 'varchar(100) DEFAULT NULL AFTER `lorry_number`' },
            { name: 'driver_name', def: 'varchar(150) DEFAULT NULL AFTER `lorry_size`' },
            { name: 'batch_number', def: 'varchar(100) DEFAULT NULL AFTER `driver_name`' },
        ];

        console.log(' Checking `stock_transfers` columns...');
        for (const col of transferCols) {
            const exists = await columnExists('stock_transfers', col.name);
            if (!exists) {
                console.log(`   ➕ Adding column \`${col.name}\` to \`stock_transfers\`...`);
                await connection.query(`ALTER TABLE \`stock_transfers\` ADD COLUMN \`${col.name}\` ${col.def}`);
            } else {
                console.log(`    Column \`${col.name}\` already exists in \`stock_transfers\`.`);
            }
        }

        // 2. Columns for `stock_transfer_items`
        const itemCols = [
            { name: 'batch_number', def: 'varchar(100) DEFAULT NULL AFTER `uom`' },
            { name: 'lot_number', def: 'varchar(100) DEFAULT NULL AFTER `batch_number`' },
            { name: 'serial_number', def: 'varchar(100) DEFAULT NULL AFTER `lot_number`' },
            { name: 'from_location_id', def: 'bigint(20) UNSIGNED DEFAULT NULL AFTER `serial_number`' },
            { name: 'to_location_id', def: 'bigint(20) UNSIGNED DEFAULT NULL AFTER `from_location_id`' },
        ];

        console.log('\n Checking `stock_transfer_items` columns...');
        for (const col of itemCols) {
            const exists = await columnExists('stock_transfer_items', col.name);
            if (!exists) {
                console.log(`   ➕ Adding column \`${col.name}\` to \`stock_transfer_items\`...`);
                await connection.query(`ALTER TABLE \`stock_transfer_items\` ADD COLUMN \`${col.name}\` ${col.def}`);
            } else {
                console.log(`    Column \`${col.name}\` already exists in \`stock_transfer_items\`.`);
            }
        }

        console.log('\n Migration v6 applied successfully! All schemas are up to date.\n');
    } catch (err) {
        console.error('❌ Migration failed:', err.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 Database connection closed.');
        }
    }
}

runMigration();
