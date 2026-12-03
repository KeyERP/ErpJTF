const adjustmentModel = require("./adjustment.model");
const adjustmentItemsModel = require("./adjustment_items.model");
const stockTransactionService = require("../stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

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
                    uom: item.uom,
                    lot_number: item.lot_number,
                    serial_number: item.serial_number,
                    location_id: item.location_id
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
                from_location_id: isAddition ? null : item.location_id,
                to_warehouse_id: isAddition ? adjustment.warehouse_id : null,
                to_location_id: isAddition ? item.location_id : null,
                quantity: Math.abs(quantity),
                lot_number: item.lot_number,
                serial_number: item.serial_number,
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

exports.getAdjustmentById = async (req, res) => {
    try {
        const { id } = req.params;
        const [adjustments] = await db.query(`
            SELECT a.*, w.warehouse_name, w.description as warehouse_location
            FROM stock_adjustments a
            LEFT JOIN warehouses w ON a.warehouse_id = w.id
            WHERE a.id = ?
        `, [id]);
        
        if (adjustments.length === 0) return res.status(404).json({ error: "Adjustment not found" });
        const adjustment = adjustments[0];
        
        // Map to uniform fields
        adjustment.customer_name = adjustment.warehouse_name;
        adjustment.customer_address = adjustment.warehouse_location;

        const [items] = await db.query(`
            SELECT ai.*, s.description as item_name 
            FROM stock_adjustment_items ai
            LEFT JOIN stock_items s ON ai.item_id = s.id
            WHERE ai.adjustment_id = ?
        `, [id]);
        
        adjustment.items = items;
        res.status(200).json(adjustment);
    } catch (error) {
        console.error("Error fetching adjustment by id:", error);
        res.status(500).json({ error: "Failed to fetch adjustment" });
    }
};
