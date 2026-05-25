const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'Backend', '.env') });

async function setupDemand() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'vis_erp_db',
    multipleStatements: true
  });

  try {
    const sql = fs.readFileSync(path.join(__dirname, 'scripts', 'demand_distribution_setup.sql'), 'utf8');
    console.log('Executing Demand and Distribution SQL script...');
    await connection.query(sql);
    console.log('Demand and Distribution tables created successfully.');
  } catch (error) {
    console.error('Error executing SQL script:', error);
  } finally {
    await connection.end();
  }
}

setupDemand();
