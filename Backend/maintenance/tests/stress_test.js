const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const API_URL = 'http://localhost:8000/api';

async function stress() {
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

        const headers = { 'Authorization': `Bearer ${token}` };

        for (let i = 0; i < 5; i++) {
            console.log(`Round ${i + 1}...`);
            const res = await fetch(`${API_URL}/inventory/grn`, { headers });
            console.log('GRN:', res.status);
            const res2 = await fetch(`${API_URL}/inventory/adjustment`, { headers });
            console.log('ADJ:', res2.status);
            await new Promise(r => setTimeout(r, 500));
        }
    } catch (err) {
        console.error('❌ Stress Test Failed:', err.message);
    }
}

stress();
