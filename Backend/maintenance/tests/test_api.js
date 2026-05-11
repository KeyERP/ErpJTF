const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const authConfig = require('../../src/config/auth');

async function test() {
    const token = jwt.sign({ id: 3435, email: 'shivaphiriyan@example.com' }, authConfig.jwtSecret, { expiresIn: '1h' });
    console.log('--- Calling POST /api/inventory/grn ---');

    const url = 'http://localhost:8000/api/inventory/grn';

    const payload = {
        supplier_id: 1, 
        warehouse_id: 1, 
        grn_date: '2026-02-20',
        po_number: 'TEST-PO-001',
        status: 1,
        items: [
            {
                item_id: 1, 
                quantity: 10,
                uom: 'PCS',
                unit_price: 100,
                total_price: 1000
            }
        ]
    };

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        console.log('Status:', response.status);
        console.log('Response:', JSON.stringify(data, null, 2));
    } catch (err) {
        console.error('Fetch failed:', err.message);
    } finally {
        process.exit();
    }
}

test();
