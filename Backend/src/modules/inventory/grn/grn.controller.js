const grnModel = require("./grn.model");
const grnItemsModel = require("./grn_items.model");
const stockTransactionService = require("../stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

exports.createGRN = async (req, res) => {
    try {
        const { supplier_id, warehouse_id, po_number, grn_date, items, status } = req.body;
        const userId = req.user ? req.user.id : null;

        // 1. Create Header
        const grn = await grnModel.create({
            supplier_id,
            warehouse_id,
            po_number,
            grn_date,
            status: status || 1, // Default Draft
            created_by: userId
        });

        const grnId = grn.id;

        // 2. Create Items
        if (items && items.length > 0) {
            for (const item of items) {
                await grnItemsModel.create({
                    grn_id: grnId,
                    item_id: item.item_id,
                    quantity: item.quantity,
                    uom: item.uom,
                    unit_price: item.unit_price,
                    total_price: item.total_price,
                    lot_number: item.lot_number,
                    batch_number: item.batch_number,
                    serial_number: item.serial_number,
                    expiry_date: item.expiry_date,
                    location_id: item.location_id
                });
            }
        }

        // 3. If Status is Approved/Posted (2 or 3), Update Stock
        if (status === 2 || status === 3) {
            for (const item of items) {
                await stockTransactionService.createTransaction({
                    txn_type: 'GRN',
                    item_id: item.item_id,
                    to_warehouse_id: warehouse_id,
                    to_location_id: item.location_id,
                    quantity: item.quantity,
                    lot_number: item.lot_number,
                    serial_number: item.serial_number,
                    expiry_date: item.expiry_date,
                    reference_doc_type: 'GRN',
                    reference_doc_id: grnId,
                    created_by: userId
                });
            }
        }

        res.status(201).json({ message: "GRN created successfully", grnId });
    } catch (error) {
        console.error("Error creating GRN:", error);
        res.status(500).json({ error: "Failed to create GRN" });
    }
};

exports.getAllGRNs = async (req, res) => {
    try {
        const [grns] = await db.query(`
            SELECT g.*, s.supplier_name 
            FROM grn_header g
            LEFT JOIN suppliers s ON g.supplier_id = s.id
            ORDER BY g.created_at DESC
        `);
        res.status(200).json(grns);
    } catch (error) {
        console.error("Error fetching GRNs:", error);
        res.status(500).json({ error: "Failed to fetch GRNs" });
    }
};

exports.getGRNById = async (req, res) => {
    try {
        const { id } = req.params;
        const [grnRows] = await db.query(`
            SELECT g.*, s.supplier_name, COALESCE(s.tin_number, s.supplier_vat_number) as supplier_tin, 
                   CONCAT(s.supplier_address_line1, ', ', IFNULL(s.supplier_address_line2, '')) as supplier_address, 
                   s.supplier_email, s.supplier_mobile_number as supplier_tel
            FROM grn_header g
            LEFT JOIN suppliers s ON g.supplier_id = s.id
            WHERE g.id = ?
        `, [id]);
        
        const grn = grnRows[0];
        if (!grn) return res.status(404).json({ error: "GRN not found" });

        const [items] = await db.query(`
            SELECT gi.*, s.description as item_name, s.stock_number
            FROM grn_items gi
            LEFT JOIN stock_items s ON gi.item_id = s.id
            WHERE gi.grn_id = ?
        `, [id]);
        
        grn.items = items;
        res.status(200).json(grn);
    } catch (error) {
        console.error("Error fetching GRN:", error);
        res.status(500).json({ error: "Failed to fetch GRN" });
    }
};

exports.updateGRNStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const userId = req.user ? req.user.id : null;

        const oldGrn = await grnModel.findById(id);
        if (!oldGrn) return res.status(404).json({ error: "GRN not found" });

        if (oldGrn.status === 3) {
            return res.status(400).json({ error: "Cannot modify status of an already Delivered GRN." });
        }

        await grnModel.update(id, { status });

        // Update stock only if transitioning from Pending (1) to Partial Delivered (2) or Delivered (3)
        if (oldGrn.status === 1 && (status === 2 || status === 3)) {
            const [items] = await db.query(`SELECT * FROM grn_items WHERE grn_id = ?`, [id]);
            for (const item of items) {
                await stockTransactionService.createTransaction({
                    txn_type: 'GRN',
                    item_id: item.item_id,
                    to_warehouse_id: oldGrn.warehouse_id,
                    to_location_id: item.location_id || null,
                    quantity: item.quantity,
                    lot_number: item.lot_number,
                    serial_number: item.serial_number,
                    expiry_date: item.expiry_date,
                    reference_doc_type: 'GRN',
                    reference_doc_id: id,
                    created_by: userId
                });
            }
        }

        res.status(200).json({ message: "GRN status updated successfully" });
    } catch (error) {
        console.error("Error updating GRN status:", error);
        res.status(500).json({ error: "Failed to update GRN status" });
    }
};
