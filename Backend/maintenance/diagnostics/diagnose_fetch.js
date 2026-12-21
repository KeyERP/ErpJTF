const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const API_URL = 'http://localhost:8000/api';

async function diagnose() {
    try {
        console.log('--- Logging in ---');
        const loginRes = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'suthan@gmail.com',
                password: 'admin123'
            })
        });

        const loginData = await loginRes.json();
        const token = loginData.token;
        console.log('✅ Logged in successfully.');

        const headers = {
            'Authorization': `Bearer ${token}`
        };

        console.log('--- Fetching GRNs ---');
        const grnRes = await fetch(`${API_URL}/inventory/grn`, { headers });
        console.log('Status GRN:', grnRes.status);
        const grnData = await grnRes.json();
        if (!grnRes.ok) console.log('❌ GRN Error Body:', JSON.stringify(grnData, null, 2));
        else console.log('✅ GRN Success (Count):', (grnData.data || grnData).length);

        console.log('--- Fetching Adjustments ---');
        const adjRes = await fetch(`${API_URL}/inventory/adjustment`, { headers });
        console.log('Status ADJ:', adjRes.status);
        const adjData = await adjRes.json();
        if (!adjRes.ok) console.log('❌ ADJ Error Body:', JSON.stringify(adjData, null, 2));
        else console.log('✅ ADJ Success (Count):', (adjData.data || adjData).length);

    } catch (err) {
        console.error('❌ Diagnostic Failed:', err.message);
    }
}

diagnose();
