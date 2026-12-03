const API_URL = 'http://localhost:8000/api';

async function testUnauthorized() {
    try {
        console.log('--- Fetching GRNs (No Token) ---');
        const res = await fetch(`${API_URL}/inventory/grn`);
        console.log('Status GRN:', res.status);
        const data = await res.json();
        console.log('Response:', JSON.stringify(data));

        console.log('--- Fetching Adjustments (No Token) ---');
        const res2 = await fetch(`${API_URL}/inventory/adjustment`);
        console.log('Status ADJ:', res2.status);
        const data2 = await res2.json();
        console.log('Response:', JSON.stringify(data2));

    } catch (err) {
        console.error('❌ Test Failed:', err.message);
    }
}

testUnauthorized();
