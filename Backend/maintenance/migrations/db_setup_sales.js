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
    console.log(`Connecting to database at ${dbConfig.host}:${dbConfig.port} as ${dbConfig.user}...`);
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to database.');

    // 1. Bill Types Table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS bill_types (
        id INT AUTO_INCREMENT PRIMARY KEY,
        billtype_code VARCHAR(50) NOT NULL UNIQUE,
        billtype_description TEXT,
        created_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table bill_types created/verified.');

    // 2. Customer Payment Updates Table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS customer_payment_updates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        payment_code VARCHAR(50),
        customer_code VARCHAR(50),
        customer_id INT,
        outstanding_amount DECIMAL(15, 2),
        received_amount DECIMAL(15, 2),
        invoice_no VARCHAR(50),
        reference_no VARCHAR(50),
        received_date DATE,
        payment_mode VARCHAR(50),
        payment_currency VARCHAR(10) DEFAULT 'LKR',
        bank VARCHAR(100),
        cheque_no VARCHAR(50),
        branch_name VARCHAR(255),
        cheque_against VARCHAR(50),
        cheque_details TEXT,
        cash_payment_type VARCHAR(50),
        created_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table customer_payment_updates created/verified.');

    // 3. Credit Notes Table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS credit_notes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        credit_note_no VARCHAR(50) UNIQUE,
        credit_note_date DATE,
        invoice_no VARCHAR(50),
        customer_code VARCHAR(50),
        hand_chit_date DATE,
        less_invoice_no VARCHAR(50),
        reference_no VARCHAR(50),
        reference_type VARCHAR(50),
        grand_total DECIMAL(15, 2),
        created_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table credit_notes created/verified.');

    // 4. Customer Credit Limit Logs Table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS customer_credit_limit_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_code VARCHAR(50),
        customer_name VARCHAR(255),
        credit_limit DECIMAL(15, 2),
        created_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table customer_credit_limit_logs created/verified.');

    // 5. Invoice Table (Header)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS invoice (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT,
        invoice_number VARCHAR(50) NOT NULL UNIQUE,
        invoice_date DATE NOT NULL,
        employee_id INT,
        ref_number VARCHAR(50),
        po_number VARCHAR(50),
        payment_terms VARCHAR(100),
        category INT,
        type INT,
        option_val INT,
        sub_total DECIMAL(15, 2) NOT NULL,
        vat_amount DECIMAL(15, 2),
        net_total DECIMAL(15, 2) NOT NULL,
        vat_rate DECIMAL(5, 2),
        discount_type VARCHAR(20),
        discount_amount DECIMAL(15, 2),
        discount DECIMAL(15, 2),
        grand_total DECIMAL(15, 2) NOT NULL,
        status INT DEFAULT 1,
        created_by INT,
        credit_days INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Table invoice created/verified.');

    // 6. Invoice Items Table (Lines)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS invoice_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        invoice_id INT NOT NULL,
        item_id INT,
        item_name VARCHAR(255),
        quantity DECIMAL(15, 2),
        uom VARCHAR(50),
        price DECIMAL(15, 2),
        discount_percentage DECIMAL(5, 2),
        discount_amount DECIMAL(15, 2),
        total DECIMAL(15, 2),
        FOREIGN KEY (invoice_id) REFERENCES invoice(id) ON DELETE CASCADE
      )
    `);
    console.log('Table invoice_items created/verified.');

  } catch (error) {
    console.error('Error setting up tables:', error);
  } finally {
    if (connection) await connection.end();
  }
}

setupTables();
