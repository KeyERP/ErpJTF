const db = require('../src/config/db');

async function fixDuplicates() {
    console.log("Starting stock balance deduplication...");
    try {
        // Find duplicates grouped by item_id and warehouse_id
        const [duplicates] = await db.query(`
            SELECT item_id, warehouse_id, COUNT(*) as cnt, SUM(qty_on_hand) as total_on_hand, SUM(IFNULL(qty_reserved, 0)) as total_reserved, MIN(id) as keep_id
            FROM stock_balances
            GROUP BY item_id, warehouse_id
            HAVING cnt > 1
        `);

        console.log(`Found ${duplicates.length} duplicate group(s).`);

        for (const dup of duplicates) {
            console.log(`Processing item_id: ${dup.item_id}, warehouse_id: ${dup.warehouse_id}, keeping ID: ${dup.keep_id}, total_on_hand: ${dup.total_on_hand}`);
            
            // Update the record we keep with total quantities
            await db.query(`
                UPDATE stock_balances 
                SET qty_on_hand = ?, qty_reserved = ?
                WHERE id = ?
            `, [dup.total_on_hand, dup.total_reserved, dup.keep_id]);

            // Delete the other duplicate records
            await db.query(`
                DELETE FROM stock_balances 
                WHERE item_id = ? AND warehouse_id = ? AND id != ?
            `, [dup.item_id, dup.warehouse_id, dup.keep_id]);
        }

        console.log("Stock balance deduplication completed successfully.");
        process.exit(0);
    } catch (err) {
        console.error("Deduplication error:", err);
        process.exit(1);
    }
}

fixDuplicates();
