const InvoiceModel = require('../src/modules/sales/invoice/invoice.model');
const db = require('../src/config/db');

async function debugInvoiceCreate() {
    console.log('--- DB CONNECTION CHECK ---');
    try {
        const [columns] = await db.query('DESCRIBE invoice');
        console.log('INVOICE COLUMNS:', columns.map(c => c.Field));
    } catch (e) {
        console.error('FAILED TO DESCRIBE INVOICE:', e.message);
    }

    console.log('\n--- STARTING INVOICE CREATE DEBUG ---');

    // Minimal payload
    const payload = {
        customer_id: 1,
        invoice_date: new Date(),
        // bill_type_id: 1, // REMOVED
        // category: 1, // REMOVED
        // type: 1, // REMOVED
        status: 1,
        vat_rate: 18,
        discount_amount: 0,
        discount_percentage: 0,
    };

    try {
        console.log('Attempting to create invoice with minimal payload:', payload);
        const result = await InvoiceModel.create(payload);
        console.log('SUCCESS! Invoice created:', result);
    } catch (err) {
        console.error('FAILED! DB Error:', err.message);
        // console.error(err);
    } finally {
        process.exit();
    }
}

debugInvoiceCreate();
