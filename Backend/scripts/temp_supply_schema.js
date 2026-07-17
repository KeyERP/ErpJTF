const fs = require('fs');
const db = require('../src/config/db');

async function checkSchema() {
  try {
    const [tables] = await db.query('SHOW TABLES');
    const tableNames = tables.map(t => Object.values(t)[0]);
    
    // Look for keywords
    const keywords = ['supplier', 'purchase', 'po_', 'rfq', 'order', 'grn', 'pay'];
    const relevantTables = tableNames.filter(name => 
      keywords.some(kw => name.toLowerCase().includes(kw))
    );
    
    let output = 'Found Relevant Tables: ' + relevantTables.join(', ') + '\n';
    
    for (const tableName of relevantTables) {
        const [desc] = await db.query(`DESCRIBE ${tableName}`);
        output += `\n--- ${tableName} ---\n`;
        output += JSON.stringify(desc, null, 2);
    }
    fs.writeFileSync('schema_output_supply.txt', output);
  } catch(e) { console.error(e); }
  finally { process.exit(); }
}
checkSchema();
