const { makeBaseController } = require("../../master/_shared/base.controller");
const SpecialDiscountModel = require("./special_discount.model");
const db = require("../../../config/db");

const baseController = makeBaseController(SpecialDiscountModel);

const SpecialDiscountController = {
    ...baseController,

    list: async (req, res) => {
        try {
            let agentFilter = "";
            const params = [];
            if (req.user?.role === 'agent') {
                agentFilter = " AND (t.created_by = ? OR i.created_by = ?)";
                params.push(req.user.id, req.user.id);
            } else if (req.query.created_by) {
                agentFilter = " AND (t.created_by = ? OR i.created_by = ?)";
                params.push(req.query.created_by, req.query.created_by);
            } else if (req.query.agent_id) {
                agentFilter = " AND (t.created_by = (SELECT user_id FROM agents WHERE id = ?) OR i.created_by = (SELECT user_id FROM agents WHERE id = ?))";
                params.push(req.query.agent_id, req.query.agent_id);
            }

            const [rows] = await db.query(`
                SELECT t.*, 
                       c.customer_name as customer_name,
                       i.invoice_number as invoice_number
                FROM special_discounts t
                LEFT JOIN customers c ON t.customer_id = c.id
                LEFT JOIN invoice i ON t.invoice_id = i.id
                WHERE t.deleted_at IS NULL ${agentFilter}
                ORDER BY t.created_at DESC
            `, params);
            res.json(rows);
        } catch (err) {
            console.error("GET DISCOUNTS ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        try {
            const data = req.body;

            // Validation: Must link to customer or invoice
            if (!data.customer_id && !data.invoice_id) {
                return res.status(400).json({
                    ok: false,
                    message: "Special Discount must be linked to a Customer or an Invoice."
                });
            }

            if (data.amount === undefined || isNaN(parseFloat(data.amount)) || parseFloat(data.amount) <= 0) {
                return res.status(400).json({
                    ok: false,
                    message: "Discount amount must be a positive value."
                });
            }

            if (!data.discount_date) data.discount_date = new Date().toISOString().slice(0, 10);
            data.created_by = req.user?.id || null;

            const result = await SpecialDiscountModel.create(data);
            res.status(201).json({
                success: true,
                message: "Special Discount applied successfully",
                id: result.id || result.insertId
            });
        } catch (err) {
            console.error("CREATE SPECIAL DISCOUNT ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getCustomerDiscounts: async (req, res) => {
        try {
            const { customerId } = req.params;
            const [rows] = await db.query(
                "SELECT * FROM special_discounts WHERE customer_id = ? AND deleted_at IS NULL",
                [customerId]
            );
            res.json(rows);
        } catch (err) {
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = SpecialDiscountController;
