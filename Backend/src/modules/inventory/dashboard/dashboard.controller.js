const stockBalanceModel = require("../stock_balance/stock_balance.model");
const stockTransactionModel = require("../stock_transaction/stock_transaction.model");
const db = require("../../../config/db");

exports.getDashboardStats = async (req, res) => {
    try {
        // Simple stats for now
        // 1. Total Stock Value (Need to join with stock_items for cost_price)
        // 2. Low Stock Items (qty_on_hand < minimum_qty, need join)

        // Since BaseModel functionality is limited, we might use raw queries for complex dashboards

        const [totalStockValueResult] = await db.query(`
            SELECT SUM(sb.qty_on_hand * si.cost_price) as total_value
            FROM stock_balances sb
            JOIN stock_items si ON sb.item_id = si.id
        `);

        // Low Stock Count
        const [lowStockResult] = await db.query(`
            SELECT COUNT(*) as count
            FROM stock_balances sb
            JOIN stock_items si ON sb.item_id = si.id
            WHERE sb.qty_on_hand <= si.re_order_level
        `);

        // Recent Movements
        const [recentMovements] = await db.query(`
            SELECT st.*, si.description as item_name
            FROM stock_transactions st
            JOIN stock_items si ON st.item_id = si.id
            ORDER BY st.created_at DESC
            LIMIT 10
        `);

        res.status(200).json({
            total_value: totalStockValueResult[0].total_value || 0,
            low_stock_count: lowStockResult[0].count || 0,
            recent_movements: recentMovements
        });
    } catch (error) {
        console.error("Error fetching dashboard stats:", error);
        res.status(500).json({ error: "Failed to fetch dashboard stats" });
    }
};
