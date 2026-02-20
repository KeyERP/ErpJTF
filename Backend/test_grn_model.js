const path = require('path');
require('dotenv').config();
const grnModel = require('./src/modules/inventory/grn/grn.model');

async function test() {
    try {
        console.log('--- Testing grnModel.findAll() ---');
        const rows = await grnModel.findAll();
        console.log(`Success! Found ${rows.length} rows.`);
    } catch (err) {
        console.error('❌ Error in findAll:', err);
    } finally {
        process.exit();
    }
}

test();
