const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'Backend', '.env') });

async function runMigration() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db',
    multipleStatements: true
  });

  try {
    const sql = fs.readFileSync(
      path.join(__dirname, 'Backend', 'scripts', 'demand_workflow_migration.sql'),
      'utf8'
    );
    console.log('Running demand workflow migration...');
    const [results] = await connection.query(sql);
    console.log('Migration successful:', results);
  } catch (error) {
    console.error('Migration error:', error.message);
  } finally {
    await connection.end();
  }
}

runMigration();
