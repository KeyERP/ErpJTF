const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function migratePaymentColumns() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST ?? '192.168.2.9',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'vis_user',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : 'vis123',
    database: process.env.DB_NAME ?? 'vis_erp_db'
  });

  try {
    console.log('Checking database table structure for customer_payment_updates...');

    const [tables] = await connection.query("SHOW TABLES LIKE 'customer_payment_updates'");
    if (!tables.length) {
      console.warn('Table customer_payment_updates does not exist; skipping payment column migration.');
      return;
    }

    const [columns] = await connection.query('SHOW COLUMNS FROM `customer_payment_updates`');
    const columnNames = columns.map((c) => c.Field);

    const queries = [];
    if (!columnNames.includes('payment_currency')) {
      queries.push("ADD COLUMN `payment_currency` VARCHAR(10) DEFAULT 'LKR'");
    }
    if (!columnNames.includes('cash_payment_type')) {
      queries.push('ADD COLUMN `cash_payment_type` VARCHAR(50) DEFAULT NULL');
    }
    if (!columnNames.includes('cheque_against')) {
      queries.push('ADD COLUMN `cheque_against` VARCHAR(50) DEFAULT NULL');
    }
    if (!columnNames.includes('branch_name')) {
      queries.push('ADD COLUMN `branch_name` VARCHAR(255) DEFAULT NULL');
    }
    if (!columnNames.includes('cheque_details')) {
      queries.push('ADD COLUMN `cheque_details` TEXT DEFAULT NULL');
    }
    if (!columnNames.includes('deleted_at')) {
      queries.push('ADD COLUMN `deleted_at` DATETIME DEFAULT NULL');
    }
    if (!columnNames.includes('is_active')) {
      queries.push('ADD COLUMN `is_active` TINYINT(1) DEFAULT 1');
    }
    if (!columnNames.includes('updated_by')) {
      queries.push('ADD COLUMN `updated_by` INT DEFAULT NULL');
    }
    if (!columnNames.includes('deleted_by')) {
      queries.push('ADD COLUMN `deleted_by` INT DEFAULT NULL');
    }

    if (queries.length > 0) {
      const sql = `ALTER TABLE \`customer_payment_updates\` ${queries.join(', ')}`;
      console.log('Executing migration:', sql);
      await connection.query(sql);
      console.log('Migration successful.');
    } else {
      console.log('All fields already exist in customer_payment_updates.');
    }
  } catch (error) {
    console.error('Error during migration:', error);
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  migratePaymentColumns();
}

module.exports = {
  migratePaymentColumns,
};
