const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const grnModel = require('../../src/modules/inventory/grn/grn.model');

async function testFetch() {
    try {
        console.log('--- Simulating Fetch ---');
        const grns = await grnModel.findAll();
        console.log('Success Fetch:', JSON.stringify(grns, null, 2));
    } catch (err) {
        console.error('❌ Fetch Error:', err);
    } finally {
        process.exit();
    }
}

testFetch();
