const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupDatabase() {
  console.log('Using DB configuration:', {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    database: process.env.DB_NAME
  });

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db',
    multipleStatements: true
  });

  try {
    const sqlPath = path.join(__dirname, '..', '..', 'scripts', 'setup_production_tables.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    console.log('Executing SQL script from:', sqlPath);
    await connection.query(sql);
    console.log('Production tables created successfully.');
  } catch (error) {
    console.error('Error executing SQL script:', error);
  } finally {
    await connection.end();
  }
}

setupDatabase();
