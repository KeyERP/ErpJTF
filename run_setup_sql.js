const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'Backend', '.env') });

async function setupDatabase() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db',
    multipleStatements: true
  });

  try {
    const sql = fs.readFileSync(path.join(__dirname, 'scripts', 'setup_production_tables.sql'), 'utf8');
    console.log('Executing SQL script...');
    await connection.query(sql);
    console.log('Production tables created successfully.');
  } catch (error) {
    console.error('Error executing SQL script:', error);
  } finally {
    await connection.end();
  }
}

setupDatabase();
