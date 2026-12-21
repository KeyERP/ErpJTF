const InvoiceController = require('../src/modules/sales/invoice/invoice.controller');
const InvoiceModel = require('../src/modules/sales/invoice/invoice.model');
const CustomerModel = require('../src/master/customer/customer.model');
const db = require('../src/config/db');

// Mock req, res
const req = {
    body: {
        customer_id: 1, // Assumes customer 1 exists
        invoice_type: 'Tax Invoice',
        place_of_supply: 'Colombo',
        invoice_date: '2026-01-16',
        items: [
            {
                stock_number: 'ITEM-001',
                description: 'Test Item',
                unit_of_measure: 'NOS',
                quantity: 10,
                unit_price: 100
            }
        ]
    }
};

const res = {
    status: (code) => ({
        json: (data) => console.log(`[${code}] RESPONSE:`, JSON.stringify(data, null, 2))
    }),
    json: (data) => console.log("RESPONSE:", JSON.stringify(data, null, 2))
};

async function runTest() {
    console.log("--- STARTING TEST ---");
    try {
        // First, ensure Customer 1 has TIN
        // We can't easily mock DB here without mocking the library, 
        // so we will rely on the actual DB connection if possible.
        // If DB connection fails, this test fails, which is valid.

        console.log("Updating Customer 1 with TIN for testing...");
        await db.query("UPDATE customers SET tin_number = 'CUS-TIN-999' WHERE id = 1");

        await InvoiceController.create(req, res);

    } catch (e) {
        console.error("TEST FAILED:", e);
    } finally {
        process.exit(0);
    }
}

runTest();
