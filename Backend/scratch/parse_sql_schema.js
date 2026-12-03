const fs = require('fs');
const path = require('path');

function main() {
  const sqlPath = path.join(__dirname, '..', '..', 'vis_erp_db.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error('SQL dump file not found at:', sqlPath);
    return;
  }

  const sqlContent = fs.readFileSync(sqlPath, 'utf8');
  
  // We want to find CREATE TABLE `name` ( ... ) ENGINE=...;
  const regex = /CREATE TABLE `(\w+)` \([\s\S]*?\) ENGINE=[\s\S]*?;/g;
  
  const targetTables = [
    'customers',
    'invoice',
    'invoice_items',
    'customer_payment_updates',
    'suppliers',
    'supplier_payments',
    'supplier_payment_updates',
    'grn_header'
  ];

  let match;
  const schemas = {};

  while ((match = regex.exec(sqlContent)) !== null) {
    const tableName = match[1];
    if (targetTables.includes(tableName)) {
      schemas[tableName] = match[0];
    }
  }

  targetTables.forEach(t => {
    if (schemas[t]) {
      console.log(`\n=================== SCHEMA FOR: ${t} ===================`);
      console.log(schemas[t]);
    } else {
      console.log(`\nTable ${t} not found in SQL dump.`);
    }
  });
}

main();
