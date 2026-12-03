const db = require('../src/config/db');

async function testDOQuery() {
    try {
        const invoiceId = 60;
        const [rows] = await db.query(`
            SELECT d.*, w.warehouse_code, w.warehouse_name,
                   (CASE WHEN d.invoice_id = i.id OR i.do_id = d.id THEN 1 ELSE 0 END) as is_direct_match
            FROM delivery_orders d 
            LEFT JOIN warehouses w ON d.warehouse_id = w.id 
            LEFT JOIN invoice i ON i.id = ?
            WHERE d.deleted_at IS NULL 
              AND (
                d.invoice_id = i.id 
                OR i.do_id = d.id 
                OR (d.customer_id = i.customer_id AND i.customer_id IS NOT NULL)
              )
            ORDER BY is_direct_match DESC, d.id DESC
        `, [invoiceId]);

        console.log(`DOs for invoice ${invoiceId}:`, rows);
        process.exit(0);
    } catch (err) {
        console.error("Error:", err);
        process.exit(1);
    }
}

testDOQuery();
