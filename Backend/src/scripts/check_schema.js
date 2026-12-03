const mysql = require("mysql2/promise");
require("dotenv").config();

async function introspect() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST || "localhost",
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "vis_erp_db",
        port: Number(process.env.DB_PORT || 3306),
    });

    try {
        const [tables] = await pool.query("SHOW TABLES");
        const tableNames = tables.map(t => Object.values(t)[0]);

        console.log(`Found ${tableNames.length} tables.`);

        for (const table of tableNames) {
            const [columns] = await pool.query(`SHOW COLUMNS FROM \`${table}\``);
            const columnNames = columns.map(c => c.Field);

            const missing = [];
            if (!columnNames.includes('created_by')) missing.push('created_by');
            if (!columnNames.includes('updated_by')) missing.push('updated_by');
            if (!columnNames.includes('deleted_by')) missing.push('deleted_by');

            if (missing.length > 0) {
                console.log(`Table '${table}' is missing: ${missing.join(', ')}`);
            } else {
                console.log(`Table '${table}' is OK.`);
            }
        }

    } catch (err) {
        console.error("Error:", err);
    } finally {
        await pool.end();
    }
}

introspect();
