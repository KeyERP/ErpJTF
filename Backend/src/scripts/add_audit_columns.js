const mysql = require("mysql2/promise");
require("dotenv").config();

async function migrate() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST || "localhost",
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "vis_erp_db",
        port: Number(process.env.DB_PORT || 3306),
    });

    try {
        const tablesToUpdate = ['users', 'password_resets'];

        for (const table of tablesToUpdate) {
            console.log(`Updating table '${table}'...`);

            // Check existing columns first to avoid duplicate column errors
            const [columns] = await pool.query(`SHOW COLUMNS FROM \`${table}\``);
            const columnNames = columns.map(c => c.Field);

            const alters = [];
            if (!columnNames.includes('created_by')) {
                alters.push('ADD COLUMN `created_by` INT NULL');
            }
            if (!columnNames.includes('updated_by')) {
                alters.push('ADD COLUMN `updated_by` INT NULL');
            }
            if (!columnNames.includes('deleted_by')) {
                alters.push('ADD COLUMN `deleted_by` INT NULL');
            }

            if (alters.length > 0) {
                const query = `ALTER TABLE \`${table}\` ${alters.join(', ')}`;
                await pool.query(query);
                console.log(`Updated '${table}': Added ${alters.length} columns.`);
            } else {
                console.log(`Table '${table}' already has all columns.`);
            }
        }
        console.log("Migration completed successfully.");

    } catch (err) {
        console.error("Migration Error:", err);
    } finally {
        await pool.end();
    }
}

migrate();
