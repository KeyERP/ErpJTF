const fs = require('fs');
const db = require('./src/config/db');

async function checkSchema() {
  try {
    const tableNames = ['customer_payment_updates', 'delivery_orders', 'delivery_order_items_detail'];
    let output = '';
    
    for (const tableName of tableNames) {
        const [desc] = await db.query(`DESCRIBE ${tableName}`);
        output += `\n--- ${tableName} ---\n`;
        output += JSON.stringify(desc, null, 2);
    }
    fs.writeFileSync('schema_output2.txt', output);
  } catch(e) { console.error(e); }
  finally { process.exit(); }
}
checkSchema();
