const { makeBaseController } = require("../../master/_shared/base.controller");
const DeliveryOrderModel = require("./delivery_order.model");
const DeliveryOrderItemsModel = require("./delivery_order_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(DeliveryOrderModel);

const DeliveryOrderController = {
    ...baseController,

    // Override create to handle master-detail insertion
    create: async (req, res) => {
        try {
            const { items, ...doData } = req.body;

            // 1. Create DO Header
            const result = await DeliveryOrderModel.create(doData);

            const doId = result.insertId || result.id;

            if (!doId) {
                throw new Error("Failed to create delivery order header");
            }

            // 2. Create DO Items
            if (items && Array.isArray(items) && items.length > 0) {
                for (const item of items) {
                    await DeliveryOrderItemsModel.create({
                        ...item,
                        delivery_order_id: doId
                    });
                }
            }

            res.status(201).json({
                success: true,
                message: "Delivery Order created successfully",
                id: doId,
                do_number: result.do_number || doData.do_number
            });

        } catch (err) {
            console.error("CREATE DELIVERY ORDER ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
                code: err?.code,
            });
        }
    },

    // Override getById to include items
    getById: async (req, res) => {
        try {
            const { id } = req.params;

            const [orders] = await db.query("SELECT * FROM delivery_order WHERE id = ?", [id]);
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
