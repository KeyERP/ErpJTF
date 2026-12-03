const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

(async () => {
    const tables = [
        'users',
        'customers',
        'departments',
        'employees',
        'equipments',
        'fleets',
        'plants',
        'sections',
        'stock_items',
        'suppliers',
        'taxes',
        'warehouses'
    ];

    let connection;
    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db',
            port: Number(process.env.DB_PORT || 3306),
        });

        console.log("Connected to DB. Checking columns...");

        for (const table of tables) {
            console.log(`Checking table: ${table}`);
            try {
                const [columns] = await connection.query(`DESCRIBE \`${table}\``);
                const columnNames = columns.map(c => c.Field);

                if (!columnNames.includes('deleted_at')) {
                    console.log(`Adding deleted_at to ${table}...`);
                    await connection.query(`ALTER TABLE \`${table}\` ADD COLUMN deleted_at DATETIME NULL DEFAULT NULL`);
                    console.log(`Done.`);
                } else {
                    console.log(`deleted_at already exists in ${table}.`);
                }

                if (!columnNames.includes('is_active')) {
                    console.log(`Adding is_active to ${table}...`);
                    // Assuming MySQL, BOOLEAN is TINYINT(1)
                    await connection.query(`ALTER TABLE \`${table}\` ADD COLUMN is_active BOOLEAN DEFAULT 1`);
                    console.log(`Done.`);
                } else {
                    console.log(`is_active already exists in ${table}.`);
                }

            } catch (e) {
                console.log(`Error processing ${table}: ${e.message}`);
            }
        }

        console.log("All done.");

    } catch (err) {
        console.error('Connection failed:', err.message);
    } finally {
        if (connection) await connection.end();
    }
})();
