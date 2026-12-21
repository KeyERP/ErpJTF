// scripts/migrate_payment_columns.js
/**
 * Safe, idempotent migration – runs on every server startup.
 * Creates & alters tables for banks, payment_deposits, payment_lines, payments.
 * Uses MySQL syntax (INT AUTO_INCREMENT, DECIMAL, ?, backticks).
 */

const db = require('../src/config/db');

async function migratePaymentColumns() {
  // Helper: add a column if it doesn't already exist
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
    // ── 1. payment_deposits: add customer_id + payment meta columns ──────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS \`payment_deposits\` (
        \`id\`            INT AUTO_INCREMENT PRIMARY KEY,
        \`deposit_code\`  VARCHAR(20),
        \`customer_id\`   INT,
        \`received_date\` DATE,
        \`payment_mode\`  VARCHAR(30) DEFAULT 'Cash',
        \`bank_name\`     VARCHAR(100),
        \`branch_name\`   VARCHAR(100),
        \`account_no\`    VARCHAR(50),
        \`cheque_no\`     VARCHAR(50),
        \`total_amount\`  DECIMAL(12,2) NOT NULL DEFAULT 0,
        \`notes\`         TEXT,
        \`created_by\`    INT,
        \`updated_by\`    INT,
        \`deleted_by\`    INT,
        \`created_at\`    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\`    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\`    TIMESTAMP NULL DEFAULT NULL
      )
    `);

    // Ensure all needed columns exist (safe for existing tables)
    await addColumnIfMissing('payment_deposits', 'customer_id',   'INT NULL');
    await addColumnIfMissing('payment_deposits', 'received_date', 'DATE NULL');
    await addColumnIfMissing('payment_deposits', 'payment_mode',  "VARCHAR(30) DEFAULT 'Cash'");
    await addColumnIfMissing('payment_deposits', 'bank_name',     'VARCHAR(100) NULL');
    await addColumnIfMissing('payment_deposits', 'branch_name',   'VARCHAR(100) NULL');
    await addColumnIfMissing('payment_deposits', 'account_no',    'VARCHAR(50) NULL');
    await addColumnIfMissing('payment_deposits', 'cheque_no',     'VARCHAR(50) NULL');
    await addColumnIfMissing('payment_deposits', 'total_amount',  'DECIMAL(12,2) NOT NULL DEFAULT 0');
    await addColumnIfMissing('payment_deposits', 'notes',         'TEXT NULL');

    // ── 2. payment_lines: link deposit → invoice with allocated amount ────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS \`payment_lines\` (
        \`id\`               INT AUTO_INCREMENT PRIMARY KEY,
        \`deposit_id\`       INT NOT NULL,
        \`invoice_id\`       INT NOT NULL,
        \`allocated_amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
        \`created_by\`       INT,
        \`updated_by\`       INT,
        \`deleted_by\`       INT,
        \`created_at\`       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\`       TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\`       TIMESTAMP NULL DEFAULT NULL
      )
    `);

    await addColumnIfMissing('payment_lines', 'deposit_id',       'INT NULL');
    await addColumnIfMissing('payment_lines', 'invoice_id',       'INT NULL');
    await addColumnIfMissing('payment_lines', 'allocated_amount', 'DECIMAL(12,2) NOT NULL DEFAULT 0');

    // ── 3. bank_accounts: ensure it exists ───────────────────────────────────
    await db.query(`
      CREATE TABLE IF NOT EXISTS \`bank_accounts\` (
        \`id\`             INT AUTO_INCREMENT PRIMARY KEY,
        \`bank_name\`      VARCHAR(100) NOT NULL,
        \`branch_name\`    VARCHAR(100),
        \`account_number\` VARCHAR(50),
        \`account_type\`   VARCHAR(30),
        \`swift_code\`     VARCHAR(30),
        \`created_by\`     INT,
        \`updated_by\`     INT,
        \`deleted_by\`     INT,
        \`created_at\`     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\`     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\`     TIMESTAMP NULL DEFAULT NULL
      )
    `);

    console.log('✅ Payment tables migrated successfully (MySQL).');
  } catch (err) {
    console.warn('⚠️  Payment migration warning:', err.message);
  }
}

module.exports = { migratePaymentColumns };
