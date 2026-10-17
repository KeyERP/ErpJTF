const express = require("express");
const router = express.Router();
const db = require("../../config/db");
const verifyToken = require("../../middlewares/auth.middleware");

const grnRoutes = require("./grn/grn.routes");
const adjustmentRoutes = require("./adjustment/adjustment.routes");
const transferRoutes = require("./transfer/transfer.routes");
const issueRoutes = require("./issue/issue.routes");
const dashboardRoutes = require("./dashboard/dashboard.routes");
const pickingService = require("./_shared/picking.service");
const stockBalanceModel = require('./stock_balance/stock_balance.model');

router.use("/grn", grnRoutes);
router.use("/adjustment", adjustmentRoutes);
router.use("/transfer", transferRoutes);
router.use("/issue", issueRoutes);
router.use("/dashboard", dashboardRoutes);

// Advanced Picking AI Suggestion
router.get('/suggest-picks', verifyToken, async (req, res) => {
    try {
        const { item_id, warehouse_id, qty, strategy } = req.query;
        if (!item_id || !warehouse_id || !qty) {
            return res.status(400).json({ success: false, message: "item_id, warehouse_id, and qty are required." });
        }
        
        const result = await pickingService.suggestPicks(item_id, warehouse_id, qty, strategy || 'FIFO');
        res.json({ success: true, data: result });
    } catch (error) {
        console.error("Error suggesting picks:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Remove duplicate verifyToken line from middle

// Add balances endpoint
router.get('/balances', verifyToken, async (req, res) => {
    try {
        console.log('🔍 [/api/inventory/balances] req.user:', req.user);
        let query = `
            SELECT 
                sb.*, 
                IFNULL(sb.qty_reserved, 0) AS qty_reserved,
                (sb.qty_on_hand - IFNULL(sb.qty_reserved, 0)) AS qty_available,
                si.description as item_name, 
                si.stock_number,
                w.warehouse_name 
            FROM stock_balances sb
            JOIN stock_items si ON sb.item_id = si.id
            JOIN warehouses w ON sb.warehouse_id = w.id
        `;
        const conditions = [];
        const params = [];

        let agentId = req.user?.agent_id || req.query.agent_id;
        let isAgent = req.user?.role?.toLowerCase() === 'agent' || Boolean(agentId);

        if (!isAgent && req.user?.id) {
            const [agtRows] = await db.query("SELECT id FROM agents WHERE user_id = ? AND deleted_at IS NULL LIMIT 1", [req.user.id]);
            if (agtRows && agtRows.length > 0) {
                isAgent = true;
                agentId = agtRows[0].id;
            }
        }

        if (isAgent) {
            conditions.push("(LOWER(w.warehouse_code) != 'rtwh' AND LOWER(w.warehouse_name) != 'retail warehouse')");
            const targetUserId = req.user?.id || 0;
            const targetAgentId = agentId || 0;
            if (req.query.warehouse_id) {
                conditions.push(`sb.warehouse_id = ? AND sb.warehouse_id IN (
                    SELECT aw.warehouse_id 
                    FROM agent_warehouses aw 
                    JOIN warehouses w ON aw.warehouse_id = w.id
                    WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                      AND LOWER(w.warehouse_code) != 'rtwh'
                      AND LOWER(w.warehouse_name) != 'retail warehouse'
                )`);
                params.push(req.query.warehouse_id, targetAgentId, targetUserId);
            } else {
                conditions.push(`sb.warehouse_id IN (
                    SELECT aw.warehouse_id 
                    FROM agent_warehouses aw 
                    JOIN warehouses w ON aw.warehouse_id = w.id
                    WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                      AND LOWER(w.warehouse_code) != 'rtwh'
                      AND LOWER(w.warehouse_name) != 'retail warehouse'
                )`);
                params.push(targetAgentId, targetUserId);
            }
        } else if (req.query.warehouse_id) {
            conditions.push("sb.warehouse_id = ?");
            params.push(req.query.warehouse_id);
        }
        if (req.query.item_id) {
            conditions.push("sb.item_id = ?");
            params.push(req.query.item_id);
        }
        if (conditions.length > 0) {
            query += " WHERE " + conditions.join(" AND ");
        }
        const [rows] = await db.query(query, params);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("Error fetching balances:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Add or update balances endpoint
router.post('/balances', verifyToken, async (req, res) => {
    try {
        const { item_name, stock_number, warehouse_name, qty_on_hand = 0, qty_reserved = 0 } = req.body;

        if ((!item_name && !stock_number) || !warehouse_name) {
            return res.status(400).json({ success: false, message: "Item Name or Stock Number, and Warehouse Name are required." });
        }

        // Look up item_id
        const searchDesc = item_name || stock_number || '';
        const searchStock = stock_number || item_name || '';
        const [[item]] = await db.query('SELECT id FROM stock_items WHERE description = ? OR stock_number = ? LIMIT 1', [searchDesc, searchStock]);
        if (!item) {
            return res.status(400).json({ success: false, message: `Stock Item not found: ${searchDesc}` });
        }

        // Look up warehouse_id
        const [[warehouse]] = await db.query('SELECT id FROM warehouses WHERE warehouse_name = ? LIMIT 1', [warehouse_name]);
        if (!warehouse) {
            return res.status(400).json({ success: false, message: `Warehouse not found: ${warehouse_name}` });
        }

        const [[existing]] = await db.query('SELECT id FROM stock_balances WHERE item_id = ? AND warehouse_id = ? LIMIT 1', [item.id, warehouse.id]);

        if (existing) {
            // Update
            await db.query(`
                UPDATE stock_balances 
                SET qty_on_hand = ?, qty_reserved = ?
                WHERE id = ?
            `, [qty_on_hand, qty_reserved, existing.id]);
        } else {
            // Insert
            await db.query(`
                INSERT INTO stock_balances (item_id, warehouse_id, qty_on_hand, qty_reserved)
                VALUES (?, ?, ?, ?)
            `, [item.id, warehouse.id, qty_on_hand, qty_reserved]);
        }

        res.json({ success: true, message: "Stock balance saved successfully" });
    } catch (error) {
        console.error("Error saving balance:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Add serials endpoint
router.get('/serials', verifyToken, async (req, res) => {
    try {
        const { item_id } = req.query;
        let query = "SELECT serial_number, item_id, lot_number FROM stock_balances WHERE serial_number IS NOT NULL AND serial_number <> '' AND qty_on_hand > 0";
        let params = [];
        if (item_id) {
            query += " AND item_id = ?";
            params.push(item_id);
        }
        const [rows] = await db.query(query, params);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("Error fetching serials:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
