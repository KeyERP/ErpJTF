const fs = require('fs');
const path = require('path');
const db = require('../src/config/db');

async function applyMigration() {
    console.log("🚀 Starting database migration v5...");
    const migrationPath = path.join(__dirname, 'migration_v5_logistics.sql');
    
    try {
        const sql = fs.readFileSync(migrationPath, 'utf8');
        const statements = sql
            .split(/;(?=(?:[^'"]|'[^']*'|"[^"]*")*$)/)
            .map(s => s.trim())
            .filter(s => s.length > 0);

        console.log(`📝 Found ${statements.length} SQL statements to execute.`);

        for (let i = 0; i < statements.length; i++) {
            const statement = statements[i];
            try {
                // Skip USE statements as the pool is already connected to the DB
                if (statement.toUpperCase().startsWith('USE ')) {
                    console.log(`⏭️ Skipping: ${statement}`);
                    continue;
                }
                
                await db.query(statement);
                console.log(`✅ Success (${i + 1}/${statements.length})`);
            } catch (err) {
                console.error(`❌ Error in statement ${i + 1}:`, err.message);
                console.error(`Statement: ${statement.substring(0, 100)}...`);
                // Continue if table already exists or column already exists?
                // For now, let's stop on real errors.
                if (!err.message.includes('already exists') && !err.message.includes('Duplicate column')) {
                    throw err;
                }
                console.log(`ℹ️ Resuming migration...`);
            }
        }

        console.log("✨ Migration v5 applied successfully!");
        process.exit(0);
    } catch (error) {
        console.error("💥 Migration failed:", error);
        process.exit(1);
    }
}

applyMigration();
