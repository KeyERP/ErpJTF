const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '192.168.2.9',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'vis_user',
    password: process.env.DB_PASSWORD || 'vis123',
    database: process.env.DB_NAME || 'vis_erp_db'
  });

  try {
    console.log('Checking database table structure for customer_payment_updates...');
    const [columns] = await connection.query('SHOW COLUMNS FROM `customer_payment_updates`');
    const columnNames = columns.map(c => c.Field);

    const queries = [];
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

main();
