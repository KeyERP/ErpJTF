const db = require('../src/config/db');
const fs = require('fs');
const path = require('path');

async function setupDemand() {
  try {
    const sqlPath = path.join(__dirname, '../../scripts/demand_distribution_setup.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    console.log('Executing Demand and Distribution SQL script...');
    
    // Split by semicolon and run each query separately since .query() might not support multiple statements depending on config
    // Actually, the pool created in db.js doesn't have multipleStatements: true by default.
    const queries = sql.split(';').map(q => q.trim()).filter(q => q.length > 0);
    
    for (const query of queries) {
      await db.query(query);
    }
    
    console.log('Demand and Distribution tables created successfully.');
  } catch (error) {
    console.error('Error executing SQL script:', error);
  } finally {
    process.exit();
  }
}

setupDemand();
