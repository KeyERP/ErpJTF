const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const dbConfig = {
  host: process.env.DB_HOST === 'localhost' ? '127.0.0.1' : (process.env.DB_HOST || '127.0.0.1'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'vis_erp_db',
  port: Number(process.env.DB_PORT || 3306)
};

async function setupTables() {
  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to database for payment tables migration.');

    // Bank accounts
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS bank_accounts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bank_name VARCHAR(255),
        branch_name VARCHAR(255),
        account_number VARCHAR(100),
        account_type VARCHAR(50),
        swipe_code VARCHAR(100),
        current_balance DECIMAL(18,2) DEFAULT 0,
        created_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table bank_accounts created/verified.');

    // Payment deposits (money moved into a bank account)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS payment_deposits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        deposit_code VARCHAR(50),
        bank_account_id INT,
        deposit_date DATE,
        amount DECIMAL(18,2),
        reference_no VARCHAR(100),
        description TEXT,
        created_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(id) ON DELETE SET NULL
      )
    `);
    console.log('Table payment_deposits created/verified.');

    // Generic payment lines to link receipts/payments to invoices/POs
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS payment_lines (
        id INT AUTO_INCREMENT PRIMARY KEY,
        payment_type VARCHAR(20), -- 'customer' or 'supplier'
        payment_id INT, -- references customer_payment_updates.id or supplier_payments.id
        invoice_no VARCHAR(100),
        po_number VARCHAR(100),
        amount DECIMAL(18,2),
        description TEXT,
        created_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table payment_lines created/verified.');

  } catch (error) {
    console.error('Error setting up payment tables:', error);
  } finally {
    if (connection) await connection.end();
  }
}

setupTables();
