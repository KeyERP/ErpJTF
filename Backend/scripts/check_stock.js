const db = require('../src/config/db');

async function checkStock() {
    try {
        const [rows] = await db.query("SELECT * FROM stock_balances WHERE item_id = 7 AND warehouse_id = 3");
        console.log("Stock Balances for Item 7 in Warehouse 3:");
        console.table(rows);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

checkStock();
