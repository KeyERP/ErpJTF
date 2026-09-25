/**
 * Automated Migration Script to sync database schema with the latest VIS ERP updates.
 *
 * Safe & Idempotent: Checks INFORMATION_SCHEMA before modifying or adding columns.
 * Run using: node scripts/run_sync_migration.js
 */

const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function runMigration() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db',
    port: process.env.DB_PORT || 3306,
    multipleStatements: true,
  });

  console.log('🚀 Starting VIS ERP Schema Migration...\n');

  async function checkColumn(table, column) {
    const [rows] = await connection.query(
      `SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_TYPE 
       FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, column]
    );
    return rows.length > 0 ? rows[0] : null;
  }

  try {
    // 1. balance_orders: delivery_order_id
    const boCol = await checkColumn('balance_orders', 'delivery_order_id');
    if (!boCol) {
      console.log('⏳ Adding delivery_order_id to balance_orders...');
      await connection.query(`
        ALTER TABLE \`balance_orders\` 
        ADD COLUMN \`delivery_order_id\` BIGINT(20) UNSIGNED DEFAULT NULL AFTER \`invoice_id\`
      `);
      console.log('  ✅ Added balance_orders.delivery_order_id');
    } else {
      console.log('  ✔️ balance_orders.delivery_order_id already exists.');
    }

    // 2. invoice_items: warehouse_id, warehouse_name, location_code, location_name
    const invoiceCols = [
      { name: 'warehouse_id', def: 'INT(11) DEFAULT NULL AFTER `returned_qty`' },
      { name: 'warehouse_name', def: 'VARCHAR(255) DEFAULT NULL AFTER `warehouse_id`' },
      { name: 'location_code', def: 'VARCHAR(100) DEFAULT NULL AFTER `warehouse_name`' },
      { name: 'location_name', def: 'VARCHAR(255) DEFAULT NULL AFTER `location_code`' },
    ];
    for (const col of invoiceCols) {
      const exists = await checkColumn('invoice_items', col.name);
      if (!exists) {
        console.log(`⏳ Adding ${col.name} to invoice_items...`);
        await connection.query(`ALTER TABLE \`invoice_items\` ADD COLUMN \`${col.name}\` ${col.def}`);
        console.log(`  ✅ Added invoice_items.${col.name}`);
      } else {
        console.log(`  ✔️ invoice_items.${col.name} already exists.`);
      }
    }

    // 3. production_fgrns: nullable iid_id & job_order_id
    console.log('⏳ Checking production_fgrns nullability...');
    await connection.query(`
      ALTER TABLE \`production_fgrns\`
      MODIFY COLUMN \`iid_id\` BIGINT(20) UNSIGNED DEFAULT NULL,
      MODIFY COLUMN \`job_order_id\` BIGINT(20) UNSIGNED DEFAULT NULL
    `);
    console.log('  ✅ production_fgrns: iid_id and job_order_id updated to nullable.');

    // 4. production_internal_issues: issued_date, issued_to
    const piiCols = [
      { name: 'issued_date', def: 'DATE DEFAULT NULL AFTER `updated_at`' },
      { name: 'issued_to', def: 'VARCHAR(255) DEFAULT NULL AFTER `issued_date`' },
    ];
    for (const col of piiCols) {
      const exists = await checkColumn('production_internal_issues', col.name);
      if (!exists) {
        console.log(`⏳ Adding ${col.name} to production_internal_issues...`);
        await connection.query(`ALTER TABLE \`production_internal_issues\` ADD COLUMN \`${col.name}\` ${col.def}`);
        console.log(`  ✅ Added production_internal_issues.${col.name}`);
      } else {
        console.log(`  ✔️ production_internal_issues.${col.name} already exists.`);
      }
    }

    // 5. sales_order_items: warehouse_id, warehouse_name, location_code, location_name
    const soCols = [
      { name: 'warehouse_id', def: 'INT(11) DEFAULT NULL AFTER `updated_at`' },
      { name: 'warehouse_name', def: 'VARCHAR(255) DEFAULT NULL AFTER `warehouse_id`' },
      { name: 'location_code', def: 'VARCHAR(100) DEFAULT NULL AFTER `warehouse_name`' },
      { name: 'location_name', def: 'VARCHAR(255) DEFAULT NULL AFTER `location_code`' },
    ];
    for (const col of soCols) {
      const exists = await checkColumn('sales_order_items', col.name);
      if (!exists) {
        console.log(`⏳ Adding ${col.name} to sales_order_items...`);
        await connection.query(`ALTER TABLE \`sales_order_items\` ADD COLUMN \`${col.name}\` ${col.def}`);
        console.log(`  ✅ Added sales_order_items.${col.name}`);
      } else {
        console.log(`  ✔️ sales_order_items.${col.name} already exists.`);
      }
    }

    // 6. stock_items: low_selling_price
    const lspCol = await checkColumn('stock_items', 'low_selling_price');
    if (!lspCol) {
      console.log('⏳ Adding low_selling_price to stock_items...');
      await connection.query(`
        ALTER TABLE \`stock_items\` 
        ADD COLUMN \`low_selling_price\` DECIMAL(12,2) DEFAULT 0.00 AFTER \`cost_price\`
      `);
      console.log('  ✅ Added stock_items.low_selling_price');
    } else {
      console.log('  ✔️ stock_items.low_selling_price already exists.');
    }

    console.log('\n✨ Database migration completed successfully! All tables are up to date.');
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
  } finally {
    await connection.end();
  }
}

runMigration();
