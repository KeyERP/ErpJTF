const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
    const tables = ['customers', 'departments', 'employees', 'equipments', 'fleets', 'plants', 'sections', 'stock_items', 'suppliers', 'taxes', 'users', 'warehouses', 'grn_header', 'grn_items'];
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db',
            port: Number(process.env.DB_PORT || 3306),
        });

        for (const table of tables) {
            console.log(`--- TABLE: ${table} ---`);
            try {
                const [columns] = await connection.query(`DESCRIBE \`${table}\``);
                columns.forEach(col => console.log(col.Field));
            } catch (e) {
                console.log(`Error describing ${table}: ${e.message}`);
            }
        }

        await connection.end();
    } catch (err) {
        console.error('Failed:', err.message);
    }
})();
