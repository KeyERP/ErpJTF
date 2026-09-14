const { makeBaseController } = require("../../master/_shared/base.controller");
const BalanceOrderModel = require("./balance_order.model");
const BalanceOrderItemsModel = require("./balance_order_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(BalanceOrderModel);

const BalanceOrderController = {
    ...baseController,

    list: async (req, res) => {
        try {
            const [rows] = await db.query(`
                SELECT b.*, i.invoice_number, d.do_number as do_number, c.customer_name 
                FROM balance_orders b
                LEFT JOIN invoice i ON b.invoice_id = i.id
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN delivery_orders d ON i.id = d.invoice_id
                WHERE b.deleted_at IS NULL 
                ORDER BY b.id DESC
            `);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET BALANCE ORDERS ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...boData } = req.body;

            // 1. Create BO Header
            if (!boData.bo_date) boData.bo_date = new Date().toISOString().slice(0, 10);

            const result = await BalanceOrderModel.create(boData);
            const boId = result.id || result.insertId;

            if (!boId) throw new Error("Failed to create balance order header");

            // 2. Create Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    await BalanceOrderItemsModel.create({
                        ...item,
                        balance_order_id: boId
                    });
                }
            }

            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Balance Order created successfully",
                id: boId,
                bo_number: result.bo_number || boData.bo_number
            });

        } catch (err) {
            await connection.rollback();
            console.error("CREATE BALANCE ORDER ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const [orders] = await db.query(`
                SELECT b.*, i.invoice_number, d.do_number as do_number, d.remarks as remarks, c.customer_name, c.tin_number as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       w.warehouse_code as warehouse_code,
                       cn.credit_note_no as credit_note_no
                FROM balance_orders b
                LEFT JOIN invoice i ON b.invoice_id = i.id
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN delivery_orders d ON i.id = d.invoice_id
                LEFT JOIN warehouses w ON d.warehouse_id = w.id
                LEFT JOIN credit_notes cn ON i.id = cn.linked_invoice_id
                WHERE b.id = ?
                LIMIT 1
            `, [id]);
            
            if (orders.length === 0) {
                return res.status(404).json({ message: "Balance Order not found" });
            }
            const order = orders[0];
            const [items] = await db.query(`
                SELECT b.*, MAX(s.description) as item_name, MAX(ii.price) as price, (b.quantity * MAX(ii.price)) as total
                FROM balance_order_items b
                LEFT JOIN stock_items s ON b.item_id = s.id
                LEFT JOIN balance_orders bo ON b.balance_order_id = bo.id
                LEFT JOIN invoice_items ii ON bo.invoice_id = ii.invoice_id AND b.item_id = ii.item_id
                WHERE b.balance_order_id = ?
                GROUP BY b.id
            `, [id]);
            res.json({ ...order, items });
        } catch (err) {
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getPendingItems: async (req, res) => {
        try {
            const { id } = req.params;
            const [orders] = await db.query(`
                SELECT bo.*, inv.customer_id 
                FROM balance_orders bo
                LEFT JOIN invoice inv ON bo.invoice_id = inv.id
                WHERE bo.id = ?
            `, [id]);
            if (orders.length === 0) {
                return res.status(404).json({ message: "Balance Order not found" });
            }
            const order = orders[0];

            // Only fetch items that haven't been fully delivered
            const [items] = await db.query(`
                SELECT b.*, s.description as item_name, (b.quantity - b.delivered_qty) as pending_qty
                FROM balance_order_items b
                LEFT JOIN stock_items s ON b.item_id = s.id
                WHERE b.balance_order_id = ? AND (b.quantity - b.delivered_qty) > 0
            `, [id]);

            res.json({ ...order, items });
        } catch (err) {
            console.error("GET PENDING BO ITEMS ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = BalanceOrderController;
