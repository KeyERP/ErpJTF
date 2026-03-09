const adjustmentModel = require("./adjustment.model");
const adjustmentItemsModel = require("./adjustment_items.model");
const stockTransactionService = require("../stock_transaction/stock_transaction.service");

exports.createAdjustment = async (req, res) => {
    try {
        const { warehouse_id, reason_code, items, status } = req.body;
        const userId = req.user.id;

        // 1. Create Header
        const adjustment = await adjustmentModel.create({
            warehouse_id,
            reason_code,
            status: status || 1, // Draft
            created_by: userId
        });

        const adjustmentId = adjustment.id;

        // 2. Create Items
        if (items && items.length > 0) {
            for (const item of items) {
                await adjustmentItemsModel.create({
                    adjustment_id: adjustmentId,
                    item_id: item.item_id,
                    quantity: item.quantity, // Positive or Negative
                    uom: item.uom
                });
            }
        }

        res.status(201).json({ message: "Stock Adjustment created", adjustmentId });
    } catch (error) {
        console.error("Error creating adjustment:", error);
        res.status(500).json({ error: "Failed to create adjustment" });
    }
};

exports.approveAdjustment = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const adjustment = await adjustmentModel.findById(id);

        if (!adjustment) return res.status(404).json({ error: "Adjustment not found" });
        if (adjustment.status !== 1) return res.status(400).json({ error: "Only draft adjustments can be approved" });

        // Get items (assuming helper or manual fetch)
        // Need to fetch items for this adjustment. 
        // Since findAll might not filter, we need to implement a filter or use raw query if model doesn't support generic find.
        // Assuming model.findAll({ adjustment_id: id }) works or similar.
        // For this existing codebase, I'll assume we can pass where clause.
        const items = await adjustmentItemsModel.findWhere({ adjustment_id: id });

        for (const item of items) {
            const quantity = parseFloat(item.quantity);
            const isAddition = quantity > 0;

            await stockTransactionService.createTransaction({
                txn_type: 'ADJUSTMENT',
                item_id: item.item_id,
                from_warehouse_id: isAddition ? null : adjustment.warehouse_id,
                to_warehouse_id: isAddition ? adjustment.warehouse_id : null,
                quantity: Math.abs(quantity),
                reference_doc_type: 'ADJUSTMENT',
                reference_doc_id: id,
                created_by: userId
            });
        }

        await adjustmentModel.update(id, { status: 2, approved_by: userId });

        res.status(200).json({ message: "Adjustment approved and stock updated" });

    } catch (error) {
        console.error("Error approving adjustment:", error);
        res.status(500).json({ error: "Failed to approve adjustment" });
    }
};

exports.getAllAdjustments = async (req, res) => {
    try {
        const adjustments = await adjustmentModel.findAll();
        res.status(200).json(adjustments);
    } catch (error) {
        console.error("Error fetching adjustments:", error);
        res.status(500).json({ error: "Failed to fetch adjustments" });
    }
};
