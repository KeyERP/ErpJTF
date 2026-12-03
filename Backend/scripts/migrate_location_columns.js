// scripts/migrate_location_columns.js
/**
 * Safe, idempotent migration script to add warehouse & location tracking columns
 * to invoice_items and sales_order_items tables.
 */

const db = require('../src/config/db');

async function migrateLocationColumns() {
  const addColumnIfMissing = async (table, column, definition) => {
    try {
      const [rows] = await db.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column]
      );
      if (rows.length === 0) {
        await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
        console.log(`  ✅ Added column ${table}.${column}`);
      }
    } catch (err) {
      console.warn(`  ⚠️  Could not add ${table}.${column}:`, err.message);
    }
  };

  try {
    // 1. Add location columns to invoice_items
    await addColumnIfMissing('invoice_items', 'warehouse_id', 'INT NULL');
    await addColumnIfMissing('invoice_items', 'warehouse_name', 'VARCHAR(255) NULL');
    await addColumnIfMissing('invoice_items', 'location_code', 'VARCHAR(100) NULL');
    await addColumnIfMissing('invoice_items', 'location_name', 'VARCHAR(255) NULL');

    // 2. Add location columns to sales_order_items
    await addColumnIfMissing('sales_order_items', 'warehouse_id', 'INT NULL');
    await addColumnIfMissing('sales_order_items', 'warehouse_name', 'VARCHAR(255) NULL');
    await addColumnIfMissing('sales_order_items', 'location_code', 'VARCHAR(100) NULL');
    await addColumnIfMissing('sales_order_items', 'location_name', 'VARCHAR(255) NULL');

    // 3. Add warehouse_id and invoice_id to delivery_orders if missing
    await addColumnIfMissing('delivery_orders', 'warehouse_id', 'INT NULL');
    await addColumnIfMissing('delivery_orders', 'invoice_id', 'BIGINT UNSIGNED NULL');

    console.log('✅ Location tracking columns migrated successfully.');
  } catch (err) {
    console.warn('⚠️ Location columns migration warning:', err.message);
  }
}

module.exports = { migrateLocationColumns };
