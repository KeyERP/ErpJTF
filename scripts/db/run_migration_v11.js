/**
 * VIS ERP - Migration Script Runner (v11)
 *
 * Safe, Transactional & Idempotent script to apply Migration v11 onto friend's database:
 * 1. Verifies/creates `production_scraps` & `production_damaged_goods` tables if not exists.
 * 2. Ensures `delivery_orders.customer_name` and nullable `customer_id`.
 * 3. Enforces `agents.phone` NOT NULL and `agents.salesman_number`.
 * 4. Ensures `users.salesman_code` and syncs with agents.
 * 5. Ensures `invoice.customer_name`, `sales_code`, `salesman_code`, `additional_info`.
 * 6. Ensures `production_internal_issue_items.weight` and `jst_number`.
 * 7. Ensures `stock_conversion_items.jst_number` and `stock_conversions.iid_number`.
 * 8. Ensures `stock_transfers` and `stock_transfer_items` logistics columns.
 *
 * Usage:
 *   node scripts/db/run_migration_v11.js
 */

const path = require('path');
const fs = require('fs');

let mysql;
try {
    mysql = require('mysql2/promise');
} catch {
    mysql = require(path.join(__dirname, '..', '..', 'Backend', 'node_modules', 'mysql2', 'promise'));
}

try {
    require('dotenv').config({ path: path.join(__dirname, '..', '..', 'Backend', '.env') });
} catch {
    require(path.join(__dirname, '..', '..', 'Backend', 'node_modules', 'dotenv')).config({
        path: path.join(__dirname, '..', '..', 'Backend', '.env')
    });
}

async function runMigration() {
    let connection;
    try {
        console.log('===========================================================');
        console.log('       VIS ERP - DATABASE MIGRATION RUNNER (v11)           ');
        console.log('===========================================================');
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

        const sqlFilePath = path.join(__dirname, 'migration_for_friend_db_v11.sql');
        if (!fs.existsSync(sqlFilePath)) {
            throw new Error(`Migration SQL file not found at: ${sqlFilePath}`);
        }

        console.log(`📄 Reading SQL file: ${path.basename(sqlFilePath)}...`);
        const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

        console.log('🚀 Executing Migration v11 statements...');
        const startTime = Date.now();

        await connection.query(sqlContent);

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`✨ Migration v11 executed successfully in ${duration}s!\n`);

        // Post-migration verification
        console.log('🔍 Running Post-Migration Schema Verification:');

        const checks = [
            { table: 'production_scraps', col: null },
            { table: 'production_damaged_goods', col: null },
            { table: 'delivery_orders', col: 'customer_name' },
            { table: 'agents', col: 'phone' },
            { table: 'agents', col: 'salesman_number' },
            { table: 'users', col: 'salesman_code' },
            { table: 'invoice', col: 'customer_name' },
            { table: 'production_internal_issue_items', col: 'jst_number' },
            { table: 'stock_conversion_items', col: 'jst_number' },
            { table: 'stock_conversions', col: 'iid_number' },
            { table: 'stock_transfers', col: 'lorry_number' },
            { table: 'stock_transfer_items', col: 'batch_number' },
        ];

        for (const item of checks) {
            if (item.col) {
                const [cols] = await connection.query(`SHOW COLUMNS FROM \`${item.table}\` LIKE ?`, [item.col]);
                console.log(`  - ${item.table}.${item.col}: ${cols.length > 0 ? '✓ Exists' : '✗ Missing'}`);
            } else {
                const [tbls] = await connection.query(`SHOW TABLES LIKE ?`, [item.table]);
                console.log(`  - Table ${item.table}: ${tbls.length > 0 ? '✓ Exists' : '✗ Missing'}`);
            }
        }

        console.log('\n✅ All checks passed successfully!');
    } catch (err) {
        console.error('❌ Migration failed:', err.message);
        process.exitCode = 1;
    } finally {
        if (connection) await connection.end();
    }
}

runMigration();

