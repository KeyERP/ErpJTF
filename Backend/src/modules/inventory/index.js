const express = require("express");
const router = express.Router();
const db = require("../../config/db");

const grnRoutes = require("./grn/grn.routes");
const adjustmentRoutes = require("./adjustment/adjustment.routes");
const transferRoutes = require("./transfer/transfer.routes");
const dashboardRoutes = require("./dashboard/dashboard.routes");
const stockBalanceModel = require('./stock_balance/stock_balance.model');

router.use("/grn", grnRoutes);
router.use("/adjustment", adjustmentRoutes);
router.use("/transfer", transferRoutes);
router.use("/dashboard", dashboardRoutes);

const verifyToken = require("../../middlewares/auth.middleware");

// Add balances endpoint
router.get('/balances', verifyToken, async (req, res) => {
    try {
        const query = `
            SELECT 
                sb.*, 
                si.description as item_name, 
                w.warehouse_name 
            FROM stock_balances sb
            JOIN stock_items si ON sb.item_id = si.id
            JOIN warehouses w ON sb.warehouse_id = w.id
        `;
        const [rows] = await db.query(query);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("Error fetching balances:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
