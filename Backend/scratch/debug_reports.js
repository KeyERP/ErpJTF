const db = require("../src/config/db");

async function checkData() {
    try {
        console.log("Checking issue data...");
        const [issues] = await db.query("SELECT status, count(*) as count FROM inventory_issues GROUP BY status");
        console.log("Status counts in inventory_issues:", issues);

        const [txns] = await db.query("SELECT txn_type, count(*) as count FROM stock_transactions GROUP BY txn_type");
        console.log("Stock Transaction counts:", txns);

        const [issueItems] = await db.query("SELECT count(*) as count FROM inventory_issue_items");
        console.log("Total items in inventory_issue_items:", issueItems[0].count);

        const [locations] = await db.query("SELECT count(*) as count FROM locations");
        console.log("Total locations:", locations[0].count);

        const [stLocs] = await db.query("SELECT from_location_id, to_location_id FROM stock_transactions WHERE txn_type = 'ISSUE' LIMIT 10");
        console.log("Sample location IDs in stock_transactions (ISSUE):", stLocs);

        const [locCount] = await db.query("SELECT id FROM locations LIMIT 5");
        console.log("Sample location IDs from locations table:", locCount);

        const [issuesWithCusts] = await db.query("SELECT i.id, i.to_customer_id, i.status FROM inventory_issues i WHERE i.status = 2 LIMIT 10");
        console.log("Issues with status 2:", issuesWithCusts);

        process.exit(0);
    } catch (err) {
        console.error("Error:", err.message);
        process.exit(1);
    }
}

checkData();
