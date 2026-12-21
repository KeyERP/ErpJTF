const db = require('../src/config/db');
const fs = require('fs');
const path = require('path');

async function runSetup() {
    try {
        const sql = fs.readFileSync(path.join(__dirname, 'setup_srm_tables.sql'), 'utf8');
        console.log('Applying SRM schema...');
        
        // Split by statement because connection pooling might not support multipleStatements by default
        const statements = sql.split(';').filter(stmt => stmt.trim() !== '');
        
        for (const stmt of statements) {
             if(stmt.trim().length > 0) {
                 await db.query(stmt);
             }
        }
        
        console.log('SRM schema applied successfully.');
    } catch (err) {
        console.error('Error applying SRM schema:', err);
    } finally {
        process.exit();
    }
}

runSetup();
