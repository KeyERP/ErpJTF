const http = require('http');

const data = JSON.stringify({
    customer_id: 1,
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: new Date().toISOString().split('T')[0],
    total_amount: 1500.00,
    tax_amount: 150.00,
    net_amount: 1350.00,
    status: 1,
    items: [
        {
            item_id: 1,
            item_name: "Test Service",
            quantity: 1,
            uom: "Pcs",
            price: 1350.00,
            discount_percentage: 0,
            discount_amount: 0,
            total: 1350.00
        }
    ]
});

const options = {
    hostname: 'localhost',
    port: 8000,
    path: '/api/sales/invoices',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    let body = '';
    res.on('data', (chunk) => body += chunk);
    res.on('end', () => {
        console.log('BODY:', body);
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.write(data);
req.end();
