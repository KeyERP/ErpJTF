const db = require('../src/config/db');
const fs = require('fs');
const path = require('path');

async function setupSRM() {
  try {
    const sqlPath = path.join(__dirname, '..', '..', 'scripts', 'srm_setup.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);
    
    console.log(`Executing ${statements.length} SQL statements...`);
    for (const statement of statements) {
      await db.query(statement);
    }
    
    console.log('SRM and PO tables created successfully.');
  } catch (error) {
    console.error('Error executing SQL script:', error);
  } finally {
    process.exit();
  }
}

setupSRM();
