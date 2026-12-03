const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

(async () => {
    const table = process.argv[2] || 'fleets';
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'vis_erp_db',
            port: Number(process.env.DB_PORT || 3306),
        });

        const [columns] = await connection.query(`DESCRIBE \`${table}\``);
        console.log('--- START ---');
        columns.forEach(c => console.log(c.Field));
        console.log('--- END ---');

        await connection.end();
    } catch (err) {
        console.error('Failed:', err.message);
    }
})();
