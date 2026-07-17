const db = require('../src/config/db');

async function findLot() {
    try {
        const [rows] = await db.query("SELECT * FROM stock_balances WHERE lot_number = '111111111111111'");
        console.log("Lot 111111111111111 found in these locations:");
        console.table(rows);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

findLot();
