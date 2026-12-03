const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'Backend', '.env') });
const authConfig = require('./Backend/src/config/auth');

async function test() {
    const token = jwt.sign({ id: 3435, email: 'shivaphiriyan@example.com' }, authConfig.jwtSecret, { expiresIn: '1h' });
    console.log('Generated Token:', token);

    const url = 'http://localhost:8000/api/inventory/grn';
    try {
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        console.log('Status:', response.status);
        console.log('Response:', JSON.stringify(data, null, 2));
    } catch (err) {
        console.error('Fetch failed:', err.message);
    }
}

test();
