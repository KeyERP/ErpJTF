const db = require('../src/config/db');

async function seedStock() {
    try {
        // Item 7, Warehouse 3, Lot 111111111111111
        const item_id = 7;
        const warehouse_id = 3;
        const lot_number = '111111111111111';
        const quantity = 1000;

        console.log(`Seeding ${quantity} units for Item ${item_id} in Warehouse ${warehouse_id} (Lot: ${lot_number})...`);

        // Check if exists
        const [rows] = await db.query(
            "SELECT * FROM stock_balances WHERE item_id = ? AND warehouse_id = ? AND lot_number = ?",
            [item_id, warehouse_id, lot_number]
        );

        if (rows.length > 0) {
            await db.query(
                "UPDATE stock_balances SET qty_on_hand = qty_on_hand + ? WHERE id = ?",
                [quantity, rows[0].id]
            );
            console.log("Updated existing balance.");
        } else {
            await db.query(
                "INSERT INTO stock_balances (item_id, warehouse_id, lot_number, qty_on_hand, qty_reserved, is_active) VALUES (?, ?, ?, ?, ?, ?)",
                [item_id, warehouse_id, lot_number, quantity, 0, 1]
            );
            console.log("Created new balance entry.");
        }

        // Also log a transaction for consistency
        await db.query(
            "INSERT INTO stock_transactions (txn_type, item_id, to_warehouse_id, quantity, lot_number, txn_date, remarks) VALUES (?, ?, ?, ?, ?, NOW(), ?)",
            ['GRN', item_id, warehouse_id, quantity, lot_number, 'Manual seed for testing']
        );
        console.log("Logged GRN transaction.");

    } catch (err) {
        console.error("Error seeding stock:", err);
    } finally {
        process.exit();
    }
}

seedStock();
