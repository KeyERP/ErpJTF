const db = require("../src/config/db");

async function testQueries() {
    try {
        console.log("Testing Customer Issuance Query...");
        const custQuery = `
            SELECT 
                c.customer_name as label,
                SUM(ii.quantity) as value
            FROM inventory_issues i
            JOIN inventory_issue_items ii ON i.id = ii.issue_id
            JOIN customers c ON i.to_customer_id = c.id
            WHERE i.status = 2
            GROUP BY i.to_customer_id
        `;
        const [custRows] = await db.query(custQuery);
        console.log("Customer Issuance Data:", custRows);

        console.log("\nTesting Location Issuance Query...");
        const locQuery = `
            SELECT 
                COALESCE(l.location_code, 'Unassigned') as label,
                SUM(st.quantity) as value
            FROM stock_transactions st
            LEFT JOIN locations l ON COALESCE(st.to_location_id, st.from_location_id) = l.id
            WHERE st.txn_type = 'ISSUE'
            GROUP BY l.id
        `;
        const [locRows] = await db.query(locQuery);
        console.log("Location Issuance Data:", locRows);

        process.exit(0);
    } catch (err) {
        console.error("Error:", err);
        process.exit(1);
    }
}

testQueries();
