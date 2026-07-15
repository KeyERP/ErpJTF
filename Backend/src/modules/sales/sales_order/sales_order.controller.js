const { makeBaseController } = require("../../master/_shared/base.controller");
const SalesOrderModel = require("./sales_order.model");
const SalesOrderItemsModel = require("./sales_order_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(SalesOrderModel);

const SalesOrderController = {
    ...baseController,

    list: async (req, res) => {
        try {
            const [rows] = await db.query(`
                SELECT s.*, c.customer_name, i.invoice_number, u.name as creator_name
                FROM sales_orders s
                LEFT JOIN invoice i ON s.invoice_id = i.id
                LEFT JOIN customers c ON s.customer_id = c.id
                LEFT JOIN users u ON s.created_by = u.id
                WHERE s.deleted_at IS NULL
                ORDER BY s.id DESC
            `);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET SALES ORDERS LIST ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;

            const [orders] = await db.query(`
                SELECT s.*, c.customer_name, c.tin_number as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       i.invoice_number as invoice_number, i.invoice_date as invoice_date,
                       u.name as creator_name
                FROM sales_orders s
                LEFT JOIN invoice i ON s.invoice_id = i.id
                LEFT JOIN customers c ON s.customer_id = c.id
                LEFT JOIN users u ON s.created_by = u.id
                WHERE s.id = ? AND s.deleted_at IS NULL
            `, [id]);
            
            if (orders.length === 0) {
                return res.status(404).json({ message: "Sales Order not found" });
            }
            const order = orders[0];

            // Fetch items
            const [items] = await db.query(`
                SELECT si.*, st.stock_number
                FROM sales_order_items si
                LEFT JOIN stock_items st ON si.item_id = st.id
                WHERE si.sales_order_id = ?
            `, [id]);

            order.items = items;
            res.json({ ok: true, data: order });

        } catch (err) {
            console.error("GET SALES ORDER BY ID ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
                code: err?.code,
            });
        }
    },

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...soData } = req.body;

            if (!soData.invoice_id) {
                throw new Error("Reference invoice is required");
            }
            if (!soData.customer_id) {
                throw new Error("Customer is required");
            }

            // Create Sales Order Header
            const created = await SalesOrderModel.create({
                ...soData,
                created_by: req.user?.id || null,
                sales_order_number: 'AUTO-GENERATED'
            }, { connection });

            const soId = created.insertId || created.id;
            if (!soId) throw new Error("Failed to create sales order header");

            // Process Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    if (!item.item_id) continue;
                    await connection.query(
                        "INSERT INTO sales_order_items (sales_order_id, item_id, item_name, quantity, uom, created_by) VALUES (?, ?, ?, ?, ?, ?)",
                        [soId, item.item_id, item.item_name, item.quantity, item.uom, req.user?.id || null]
                    );
                }
            }

            await connection.commit();

            const finalOrder = await SalesOrderModel.findById(soId);

            res.status(201).json({
                ok: true,
                message: "Sales Order created successfully",
                data: finalOrder
            });

        } catch (err) {
            await connection.rollback();
            console.error("CREATE SALES ORDER ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
            });
        } finally {
            connection.release();
        }
    }
};

module.exports = SalesOrderController;
