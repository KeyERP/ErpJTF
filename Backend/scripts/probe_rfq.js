const db = require('../src/config/db');

async function checkData() {
    try {
        const [rfqs] = await db.query('SELECT * FROM procurement_rfqs');
        console.log('RFQs:', rfqs);

        const [rfqSuppliers] = await db.query('SELECT * FROM procurement_rfq_suppliers');
        console.log('RFQ Suppliers:', rfqSuppliers);

        const [suppliers] = await db.query('SELECT * FROM suppliers');
        console.log('Suppliers (First 5):', suppliers.slice(0, 5));

        const [rfqDetailsSuppliers] = await db.query(`
            SELECT rs.*, s.supplier_name, s.supplier_email
            FROM procurement_rfq_suppliers rs
            JOIN suppliers s ON rs.supplier_id = s.id
        `);
        console.log('Joined RFQ Details Suppliers:', rfqDetailsSuppliers);
        
    } catch (e) {
        console.error('Error during database check:', e);
    } finally {
        process.exit(0);
    }
}

checkData();
