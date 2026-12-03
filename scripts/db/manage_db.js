const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

// Load environment variables from Backend/.env
require('dotenv').config({ path: path.join(__dirname, '..', '..', 'Backend', '.env') });

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'vis_erp_db',
  port: Number(process.env.DB_PORT || 3306),
  multipleStatements: true
};

async function getConnection() {
  return await mysql.createConnection(dbConfig);
}

// 1. Run Setup SQL (setup_production_tables.sql)
async function runProductionTablesSetup() {
  console.log('🚀 Running Production Tables Setup...');
  const connection = await getConnection();
  try {
    const sqlPath = path.join(__dirname, '..', 'setup_production_tables.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await connection.query(sql);
    console.log('✅ Production tables setup successful.');
  } catch (error) {
    console.error('❌ Production tables setup error:', error.message);
  } finally {
    await connection.end();
  }
}

// 2. Run Demand Setup (demand_distribution_setup.sql)
async function runDemandSetup() {
  console.log('🚀 Running Demand Setup...');
  const connection = await getConnection();
  try {
    const sqlPath = path.join(__dirname, '..', 'demand_distribution_setup.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await connection.query(sql);
    console.log('✅ Demand and Distribution tables setup successful.');
  } catch (error) {
    console.error('❌ Demand setup error:', error.message);
  } finally {
    await connection.end();
  }
}

// 3. Run SRM Setup (srm_setup.sql)
async function runSrmSetup() {
  console.log('🚀 Running SRM Setup...');
  const connection = await getConnection();
  try {
    const sqlPath = path.join(__dirname, '..', 'srm_setup.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await connection.query(sql);
    console.log('✅ SRM and PO tables setup successful.');
  } catch (error) {
    console.error('❌ SRM setup error:', error.message);
  } finally {
    await connection.end();
  }
}

// 4. Run Demand Workflow Migration (demand_workflow_migration.sql)
async function runDemandWorkflowMigration() {
  console.log('🚀 Running Demand Workflow Migration...');
  const connection = await getConnection();
  try {
    const sqlPath = path.join(__dirname, '..', '..', 'Backend', 'scripts', 'demand_workflow_migration.sql');
    if (!fs.existsSync(sqlPath)) {
      console.warn(`⚠️ Migration SQL file not found at ${sqlPath}. Skipping.`);
      return;
    }
    const sql = fs.readFileSync(sqlPath, 'utf8');
    const [results] = await connection.query(sql);
    console.log('✅ Demand workflow migration successful:', results);
  } catch (error) {
    console.error('❌ Demand workflow migration error:', error.message);
  } finally {
    await connection.end();
  }
}

// 5. Fix Users Table (Add Audit Columns)
async function fixUsersTable() {
  console.log('🚀 Checking users table for audit columns...');
  const connection = await getConnection();
  try {
    await connection.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS created_by BIGINT DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS updated_by BIGINT DEFAULT NULL
    `);
    console.log('✅ Users table check / update complete.');
  } catch (error) {
    console.error('❌ Fix users table error:', error.message);
  } finally {
    await connection.end();
  }
}

// 6. Check Columns Schema
async function checkColumns() {
  console.log('🚀 Describing sales/returns tables schema...');
  const connection = await getConnection();
  try {
    for (const table of ['dispatch_notes', 'dispatch_note_items', 'material_returns', 'material_return_items']) {
      try {
        const [cols] = await connection.query(`DESCRIBE ${table}`);
        console.log(`\n--- ${table} columns ---`);
        console.log(cols.map(c => `${c.Field} (${c.Type}) - Null: ${c.Null}`).join('\n'));
      } catch (e) {
        console.log(`⚠️ Table ${table} not found or error:`, e.message);
      }
    }
  } catch (error) {
    console.error('❌ Check columns error:', error.message);
  } finally {
    await connection.end();
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
Database Management Utility for VIS ERP
Usage: node scripts/db/manage_db.js [options]

Options:
  --production-tables          Run setup_production_tables.sql
  --demand-setup               Run demand_distribution_setup.sql
  --srm-setup                  Run srm_setup.sql
  --demand-migration           Run demand_workflow_migration.sql
  --fix-users                  Add created_by and updated_by columns to users table
  --check-cols                 Describe schema of dispatch and material return tables
  --all                        Run all setups and migrations (except check-cols)
    `);
    process.exit(0);
  }

  try {
    if (args.includes('--production-tables') || args.includes('--all')) {
      await runProductionTablesSetup();
    }
    if (args.includes('--demand-setup') || args.includes('--all')) {
      await runDemandSetup();
    }
    if (args.includes('--srm-setup') || args.includes('--all')) {
      await runSrmSetup();
    }
    if (args.includes('--demand-migration') || args.includes('--all')) {
      await runDemandWorkflowMigration();
    }
    if (args.includes('--fix-users') || args.includes('--all')) {
      await fixUsersTable();
    }
    if (args.includes('--check-cols')) {
      await checkColumns();
    }
    console.log('\n🎉 DB operations finished successfully!');
  } catch (err) {
    console.error('💥 Critical database operation failed:', err.message);
  } finally {
    process.exit(0);
  }
}

main();
