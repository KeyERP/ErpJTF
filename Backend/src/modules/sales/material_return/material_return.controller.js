const { makeBaseController } = require("../../master/_shared/base.controller");
const MaterialReturnModel = require("./material_return.model");
const MaterialReturnItemsModel = require("./material_return_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(MaterialReturnModel);

const MaterialReturnController = {
    ...baseController,

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...returnData } = req.body;

            // 1. Create Return Header
            const result = await MaterialReturnModel.create(returnData);
            const returnId = result.insertId || result.id;

            if (!returnId) throw new Error("Failed to create material return header");

            // 2. Process Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    // a) Create Detail
                    await MaterialReturnItemsModel.create({
                        ...item,
                        return_id: returnId
                    });

                    // b) Update Invoice tracking (returned_qty)
                    if (returnData.invoice_id) {
                        await connection.query(
                            "UPDATE invoice_items SET returned_qty = returned_qty + ? WHERE invoice_id = ? AND item_id = ?",
                            [item.quantity, returnData.invoice_id, item.item_id]
                        );
                    }

                    // c) Record Stock Movement (Stock In)
                    await connection.query(
                        "INSERT INTO stock_ledger (item_id, warehouse_id, transaction_type, quantity, reference_doc_type, reference_doc_id, created_by) VALUES (?, ?, 'RETURN', ?, 'Return', ?, ?)",
                        [item.item_id, returnData.warehouse_id || null, item.quantity, returnId, req.user?.id || null]
                    );
                }
            }

            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Material Return processed and stock updated successfully",
                id: returnId,
                return_number: result.return_number || returnData.return_number
            });

        } catch (err) {
            await connection.rollback();
            console.error("CREATE MATERIAL RETURN ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    }
};

module.exports = MaterialReturnController;
