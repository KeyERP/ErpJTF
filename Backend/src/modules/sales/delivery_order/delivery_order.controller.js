const { makeBaseController } = require("../../master/_shared/base.controller");
const DeliveryOrderModel = require("./delivery_order.model");
const DeliveryOrderItemsModel = require("./delivery_order_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(DeliveryOrderModel);

const DeliveryOrderController = {
    ...baseController,

    // Override create to handle master-detail, fulfillment tracking, and stock ledger
    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...doData } = req.body;

            // 1. Create DO Header
            // We use the model for generation but handle linkage here
            const result = await DeliveryOrderModel.create(doData);
            const doId = result.insertId || result.id;
            if (!doId) throw new Error("Failed to create delivery order header");

            // 2. Process Items and update Invoice tracking
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    // a) Create DO Item Detail
                    await DeliveryOrderItemsModel.create({
                        ...item,
                        delivery_order_id: doId
                    });

                    // b) If linked to an invoice, update delivered quantity
                    if (item.invoice_item_id) {
                        await connection.query(
                            "UPDATE invoice_items SET delivered_qty = delivered_qty + ? WHERE id = ?",
                            [item.quantity, item.invoice_item_id]
                        );
                    }

                    // c) Record Stock Movement (Stock Out)
                    await connection.query(
                        "INSERT INTO stock_ledger (item_id, warehouse_id, transaction_type, quantity, reference_doc_type, reference_doc_id, created_by) VALUES (?, ?, 'OUT', ?, 'DO', ?, ?)",
                        [item.item_id, doData.warehouse_id || null, item.quantity, doId, req.user?.id || null]
                    );
                }
            }

            // 3. Update Invoice Header Status if linked
            if (doData.invoice_id) {
                // Check if all items for this invoice are fulfilled
                const [remaining] = await connection.query(
                    "SELECT SUM(quantity - delivered_qty) as total_pending FROM invoice_items WHERE invoice_id = ?",
                    [doData.invoice_id]
                );

                const totalPending = remaining[0].total_pending || 0;
                let newStatus = 'Partial';
                if (totalPending <= 0) {
                    newStatus = 'Fulfilled';
                }

                await connection.query(
                    "UPDATE invoice SET delivery_status = ? WHERE id = ?",
                    [newStatus, doData.invoice_id]
                );
            }

            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Delivery Order created and stock issued successfully",
                id: doId,
                do_number: result.do_number || doData.do_number
            });

        } catch (err) {
            await connection.rollback();
            console.error("CREATE DELIVERY ORDER ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
            });
        } finally {
            connection.release();
        }
    },

    // Override getById to include items
    getById: async (req, res) => {
        try {
            const { id } = req.params;

            const [orders] = await db.query("SELECT * FROM delivery_orders WHERE id = ?", [id]);
            if (orders.length === 0) {
                return res.status(404).json({ message: "Delivery Order not found" });
            }
            const order = orders[0];

            // Fetch items
            const [items] = await db.query("SELECT * FROM delivery_order_items WHERE delivery_order_id = ?", [id]);

            res.json({ ...order, items });

        } catch (err) {
            console.error("GET DELIVERY ORDER ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
                code: err?.code,
            });
        }
    }
};

module.exports = DeliveryOrderController;
