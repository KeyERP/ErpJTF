const InvoiceModel = require('../src/modules/sales/invoice/invoice.model');
const db = require('../src/config/db');

async function debugInvoiceCreate() {
    console.log('--- STARTING INVOICE CREATE DEBUG ---');

    // Simulate payload from frontend
    const payload = {
        customer_id: 1, // Ensure this customer exists or use a valid ID
        invoice_date: '2023-10-27',
        ref_number: 'TEST-REF-001',
        po_number: 'PO-123',
        payment_terms: 'NET30',
        // bill_type_id: 1, // Removed as per controller fix
        status: 1,
        vat_rate: 18,
        discount_amount: 0,
        discount_percentage: 0,
        sub_total: 100,
        vat_amount: 18,
        net_total: 100,
        grand_total: 118,
        discount: 0,
        category: 1,
        type: 1
    };

    try {
        console.log('Attempting to create invoice with payload:', payload);
        const result = await InvoiceModel.create(payload);
        console.log('SUCCESS! Invoice created:', result);
    } catch (err) {
        console.error('FAILED! DB Error:', err.message);
        console.error('Full Error:', err);
    } finally {
        process.exit();
    }
}

debugInvoiceCreate();
