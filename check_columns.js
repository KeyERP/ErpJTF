const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'Backend', '.env') });
const db = require('./Backend/src/config/db');

async function check() {
    try {
        const [cols] = await db.query('DESCRIBE grn_header');
        console.log('--- grn_header columns ---');
        console.log(JSON.stringify(cols, null, 2));

        const [colsItems] = await db.query('DESCRIBE grn_items');
        console.log('--- grn_items columns ---');
        console.log(JSON.stringify(colsItems, null, 2));

        const [users] = await db.query('DESCRIBE users');
        console.log('--- users columns ---');
        console.log(JSON.stringify(users, null, 2));

    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

check();
