/**
 * VIS ERP - Migration Script Runner (v5)
 *
 * Safe & Idempotent script to apply Migration v5 onto friend's database:
 * 1. Creates `stock_conversions` table if not exists.
 * 2. Creates `stock_conversion_items` table if not exists.
 * 3. Updates `production_internal_issues.mr_id` to allow NULL values.
 *
 * Usage:
 *   node scripts/db/run_migration_v5.js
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
        console.log('🚀 Running Migration v5...\n');

        // Check if table exists helper
        async function tableExists(tableName) {
            const [rows] = await connection.query(
                `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES 
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
                [tableName]
            );
            return rows.length > 0;
        }

        // Check column nullable helper
        async function getColumnInfo(tableName, columnName) {
            const [rows] = await connection.query(
                `SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_TYPE 
                 FROM INFORMATION_SCHEMA.COLUMNS 
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
                [tableName, columnName]
            );
            return rows.length > 0 ? rows[0] : null;
        }

        // 1. Table `stock_conversions`
        const scExists = await tableExists('stock_conversions');
        if (!scExists) {
            console.log('⏳ Creating table `stock_conversions`...');
            await connection.query(`
                CREATE TABLE IF NOT EXISTS \`stock_conversions\` (
                  \`id\` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
                  \`conversion_number\` varchar(50) NOT NULL,
                  \`conversion_date\` date NOT NULL,
                  \`warehouse_id\` bigint(20) UNSIGNED DEFAULT NULL,
                  \`po_number\` varchar(100) DEFAULT NULL,
                  \`grn_number\` varchar(100) DEFAULT NULL,
                  \`source_item_id\` bigint(20) UNSIGNED DEFAULT NULL,
                  \`source_stock_number\` varchar(100) NOT NULL,
                  \`source_description\` text DEFAULT NULL,
                  \`source_uom\` varchar(50) DEFAULT NULL,
                  \`source_weight\` decimal(15,2) DEFAULT 0.00,
                  \`source_original_serial\` varchar(100) DEFAULT NULL,
                  \`source_transformed_serial\` varchar(100) DEFAULT NULL,
                  \`source_lot_number\` varchar(100) DEFAULT NULL,
                  \`split_count\` int(11) NOT NULL DEFAULT 4,
                  \`extension_pattern\` varchar(50) DEFAULT '/{n}',
                  \`total_output_weight\` decimal(15,2) DEFAULT 0.00,
                  \`scrap_weight\` decimal(15,2) DEFAULT 0.00,
                  \`status\` varchar(50) DEFAULT 'Converted',
                  \`iid_number\` varchar(100) DEFAULT NULL,
                  \`remarks\` text DEFAULT NULL,
                  \`created_by\` bigint(20) UNSIGNED DEFAULT NULL,
                  \`created_at\` timestamp NOT NULL DEFAULT current_timestamp(),
                  \`updated_at\` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
                  PRIMARY KEY (\`id\`),
                  UNIQUE KEY \`conversion_number\` (\`conversion_number\`),
                  KEY \`idx_warehouse_id\` (\`warehouse_id\`),
                  KEY \`idx_source_item_id\` (\`source_item_id\`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            `);
            console.log('  ✅ Table `stock_conversions` created successfully.');
        } else {
            console.log('  ✔️ Table `stock_conversions` already exists.');
        }

        // 2. Table `stock_conversion_items`
        const sciExists = await tableExists('stock_conversion_items');
        if (!sciExists) {
            console.log('⏳ Creating table `stock_conversion_items`...');
            await connection.query(`
                CREATE TABLE IF NOT EXISTS \`stock_conversion_items\` (
                  \`id\` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
                  \`conversion_id\` bigint(20) UNSIGNED NOT NULL,
                  \`item_index\` int(11) NOT NULL,
                  \`stock_number\` varchar(100) NOT NULL,
                  \`description\` text DEFAULT NULL,
                  \`uom\` varchar(50) DEFAULT NULL,
                  \`weight\` decimal(15,2) DEFAULT 0.00,
                  \`serial_number\` varchar(100) NOT NULL,
                  \`jst_number\` varchar(100) DEFAULT NULL,
                  \`lot_number\` varchar(100) DEFAULT NULL,
                  \`created_stock_item_id\` bigint(20) UNSIGNED DEFAULT NULL,
                  \`created_at\` timestamp NOT NULL DEFAULT current_timestamp(),
                  PRIMARY KEY (\`id\`),
                  KEY \`conversion_id\` (\`conversion_id\`),
                  KEY \`idx_created_stock_item_id\` (\`created_stock_item_id\`),
                  CONSTRAINT \`stock_conversion_items_ibfk_1\` FOREIGN KEY (\`conversion_id\` ) REFERENCES \`stock_conversions\` (\`id\`) ON DELETE CASCADE
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
            `);
            console.log('  ✅ Table `stock_conversion_items` created successfully.');
        } else {
            console.log('  ✔️ Table `stock_conversion_items` already exists.');
        }

        // 3. Update `production_internal_issues.mr_id`
        const colInfo = await getColumnInfo('production_internal_issues', 'mr_id');
        if (colInfo) {
            if (colInfo.IS_NULLABLE === 'NO') {
                console.log('⏳ Modifying `production_internal_issues.mr_id` to allow NULL values...');
                await connection.query(`
                    ALTER TABLE \`production_internal_issues\`
                    MODIFY COLUMN \`mr_id\` bigint(20) UNSIGNED DEFAULT NULL;
                `);
                console.log('  ✅ Column `mr_id` in `production_internal_issues` modified to NULLABLE.');
            } else {
                console.log('  ✔️ Column `production_internal_issues.mr_id` is already NULLABLE.');
            }
        } else {
            console.log('  ⚠️ Column `mr_id` not found in `production_internal_issues`.');
        }

        console.log('\n✨ Migration v5 completed successfully! Friend\'s database is now fully up to date.');
    } catch (error) {
        console.error('\n❌ Migration failed with error:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

runMigration();
