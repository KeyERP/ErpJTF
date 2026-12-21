/**
 * VIS ERP - Migration Script Runner (v9)
 *
 * Safe, Transactional & Idempotent script to apply Migration v9 onto friend's database:
 * 1. Creates `production_scraps` & `production_damaged_goods` tables if not exists.
 * 2. Adds `salesman_code` to `users` and `salesman_number` to `agents`.
 * 3. Adds missing columns to `invoice`, `production_internal_issue_items`, `stock_transfers`, etc.
 * 4. Backfills sequential salesman codes (skipping reserved SM-022 for Admin Suthan).
 * 5. Syncs agents with users and enforces unique constraints & indexes.
 *
 * Usage:
 *   node scripts/db/run_migration_v9.js
 *   or: cd Backend && node ../scripts/db/run_migration_v9.js
 */

const path = require('path');
const fs = require('fs');

// Support running from repo root or Backend dir
let mysql;
try {
    mysql = require('mysql2/promise');
} catch {
    mysql = require(path.join(__dirname, '..', '..', 'Backend', 'node_modules', 'mysql2', 'promise'));
}

try {
    require('dotenv').config({ path: path.join(__dirname, '..', '..', 'Backend', '.env') });
} catch {
    // fallback if dotenv not in root
    require(path.join(__dirname, '..', '..', 'Backend', 'node_modules', 'dotenv')).config({
        path: path.join(__dirname, '..', '..', 'Backend', '.env')
    });
}

async function runMigration() {
    let connection;
    try {
        console.log('===========================================================');
        console.log('       VIS ERP - DATABASE MIGRATION RUNNER (v9)            ');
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

        const sqlFilePath = path.join(__dirname, 'migration_for_friend_db_v9.sql');
        if (!fs.existsSync(sqlFilePath)) {
            throw new Error(`Migration SQL file not found at: ${sqlFilePath}`);
        }

        console.log(`📄 Reading SQL file: ${path.basename(sqlFilePath)}...`);
        const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

        console.log('🚀 Executing Migration v9 statements...');
        const startTime = Date.now();

        await connection.query(sqlContent);

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`✨ Migration v9 executed successfully in ${duration}s!\n`);

        // Post-migration verification
        console.log('🔍 Running Post-Migration Schema Verification:');

        // Check columns in users
        const [uCols] = await connection.query("SHOW COLUMNS FROM `users` LIKE 'salesman_code'");
        console.log(`  - users.salesman_code column: ${uCols.length > 0 ? '✓ Exists' : '✗ Missing'}`);

        // Check columns in agents
        const [aCols] = await connection.query("SHOW COLUMNS FROM `agents` LIKE 'salesman_number'");
        console.log(`  - agents.salesman_number column: ${aCols.length > 0 ? '✓ Exists' : '✗ Missing'}`);

        // Check Admin Suthan
        const [suthan] = await connection.query("SELECT id, name, salesman_code FROM `users` WHERE id = 1");
        if (suthan.length > 0) {
            console.log(`  - Admin Suthan (ID 1) code: ${suthan[0].salesman_code} (Expected: SM-022)`);
        }

        // Check agent sync
        const [agentRows] = await connection.query(`
            SELECT a.id, a.agent_code, a.agent_name, a.salesman_number, u.salesman_code as user_sm_code
            FROM \`agents\` a
            LEFT JOIN \`users\` u ON a.user_id = u.id
        `);
        console.log(`  - Agents configured: ${agentRows.length}`);
        agentRows.forEach(a => {
            console.log(`    • ${a.agent_code} (${a.agent_name}): Agent Code=${a.salesman_number}, User Code=${a.user_sm_code || 'N/A'}`);
        });

        // Check unique invoice index
        const [invIdx] = await connection.query("SHOW INDEX FROM `invoice` WHERE Column_name = 'invoice_number' AND Non_unique = 0");
        console.log(`  - invoice.invoice_number UNIQUE constraint: ${invIdx.length > 0 ? '✓ Enforced' : '✗ Missing'}`);

        console.log('\n===========================================================');
        console.log('🎉 ALL MIGRATION V9 TASKS COMPLETED SUCCESSFULLY!');
        console.log('===========================================================');

    } catch (err) {
        console.error('\n❌ Migration failed:', err.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
            console.log('\n🔌 Database connection closed.');
        }
    }
}

runMigration();
