const path = require('path');
require('dotenv').config();
const db = require('./src/config/db');

async function check() {
    try {
        const [cols] = await db.query('DESCRIBE users');
        const fields = cols.map(c => c.Field);
        console.log('Columns in users:', fields.join(', '));

        const required = ['id', 'name', 'email'];
        required.forEach(req => {
            if (!fields.includes(req)) {
                console.log(`❌ Missing in users: ${req}`);
            } else {
                console.log(`✅ Present in users: ${req}`);
            }
        });
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

check();
