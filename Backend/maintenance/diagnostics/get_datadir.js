const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../../src/config/db');

async function get() {
    try {
        const [rows] = await db.query('SHOW VARIABLES LIKE "datadir"');
        console.log('DATADIR:', rows[0].Value);
        const [dbName] = await db.query('SELECT DATABASE() as db');
        console.log('DATABASE:', dbName[0].db);
    } catch(err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}
get();
