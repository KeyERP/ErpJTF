const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'Backend', '.env') });
const db = require('./Backend/db');

async function check() {
    try {
        for (const table of ['dispatch_notes', 'dispatch_note_items', 'material_returns', 'material_return_items']) {
            try {
                const [cols] = await db.query(`DESCRIBE ${table}`);
                console.log(`--- ${table} columns ---`);
                console.log(cols.map(c => `${c.Field} (${c.Type}) - Null: ${c.Null}`).join('\n'));
            } catch (e) {
                console.log(`Table ${table} error:`, e.message);
            }
        }
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

check();
