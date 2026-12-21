const db = require('../../src/config/db');

async function testValuation() {
    try {
        const query = `
            SELECT 
                si.id, si.description as item_name, si.stock_number as item_code, 
                sb.qty_on_hand as quantity, si.unit_price as price, 
                (sb.qty_on_hand * si.unit_price) as total_value,
                w.warehouse_name
            FROM stock_balances sb
            JOIN stock_items si ON sb.item_id = si.id
            JOIN warehouses w ON sb.warehouse_id = w.id
            WHERE sb.qty_on_hand > 0
        `;
        const [rows] = await db.query(query);
        console.log("Success:", rows.length);
        process.exit(0);
    } catch (err) {
        console.error("Valuation Error:", err.message);
        process.exit(1);
    }
}

testValuation();
