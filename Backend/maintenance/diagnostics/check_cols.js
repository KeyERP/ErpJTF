const db = require('../../src/config/db');

async function checkColumns() {
    try {
        const [rows] = await db.query("SHOW COLUMNS FROM stock_items");
        console.log(rows);
        process.exit(0);
    } catch(err) {
        process.exit(1);
    }
}
checkColumns();
