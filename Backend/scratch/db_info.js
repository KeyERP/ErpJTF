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
    const [tables] = await connection.query('SHOW TABLES');
    console.log('Tables in database:');
    const tableNames = tables.map(r => Object.values(r)[0]);
    console.log(tableNames);

    const tablesToDescribe = [
      'customers',
      'invoice',
      'invoice_items',
      'customer_payment_updates',
      'suppliers',
      'supplier_payments',
      'grn_header'
    ];

    for (const t of tablesToDescribe) {
      if (tableNames.includes(t)) {
        console.log(`\n--- Structure of ${t} ---`);
        const [fields] = await connection.query(`DESCRIBE \`${t}\``);
        console.table(fields.map(f => ({
          Field: f.Field,
          Type: f.Type,
          Null: f.Null,
          Key: f.Key,
          Default: f.Default,
          Extra: f.Extra
        })));
      } else {
        console.log(`\nTable ${t} does not exist.`);
      }
    }
  } catch (error) {
    console.error('Error querying DB:', error);
  } finally {
    await connection.end();
  }
}

main();
