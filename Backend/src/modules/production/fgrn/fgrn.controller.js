const fgrnModel = require("./fgrn.model");
const fgrnItemsModel = require("./fgrn_items.model");
const stockTransactionService = require("../../inventory/stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

exports.createFGRN = async (req, res) => {
    try {
        const { iid_id, job_order_id, batch_no, warehouse_id, items, remarks } = req.body;
        const userId = req.user ? req.user.id : null;

        // Validation: FGRN Qty <= MR Qty
        // We'll fetch the MR quantity for the items being received.
        // For simplicity, we compare with the Material Request items related to the JO.
        for (const item of items) {
            const [mrItem] = await db.query(`
                SELECT mri.quantity 
                FROM production_material_request_items mri
                JOIN production_job_orders jo ON mri.mr_id = jo.mr_id
                WHERE jo.id = ? AND mri.stock_item_id = ?
                LIMIT 1
            `, [job_order_id, item.stock_item_id]);

            // If we are producing the Finished Good, and it's in the JO quantity:
            const [joItem] = await db.query(`
                SELECT quantity FROM production_job_orders WHERE id = ?
            `, [job_order_id]);

            const limitQty = joItem[0] ? joItem[0].quantity : 0;
            
            // Check total produced so far
            const [produced] = await db.query(`
                SELECT SUM(fgi.quantity_produced) as total_produced 
                FROM production_fgrn_items fgi
                JOIN production_fgrns fg ON fgi.fgrn_id = fg.id
                WHERE fg.job_order_id = ? AND fgi.stock_item_id = ?
            `, [job_order_id, item.stock_item_id]);

            const totalProduced = parseFloat(produced[0].total_produced || 0);
            if (totalProduced + parseFloat(item.quantity_produced) > limitQty) {
                throw new Error(`Quantity Validation Failed: Total produced (${totalProduced + parseFloat(item.quantity_produced)}) exceeds Job Order quantity (${limitQty})`);
            }
        }

        // Create Header
        const fgrn = await fgrnModel.create({
            iid_id,
            job_order_id,
            batch_no,
            warehouse_id,
            status: 'Received',
            remarks,
            created_by: userId
        });

        // Create Items & Update Stock
        if (items && items.length > 0) {
            for (const item of items) {
                await fgrnItemsModel.create({
                    fgrn_id: fgrn.id,
                    stock_item_id: item.stock_item_id,
                    description: item.description,
                    uom: item.uom,
                    quantity_produced: item.quantity_produced,
                    weight: item.weight,
                    serial_no: item.serial_no,
                    lot_no: item.lot_no
                });

                // Update Stock (Add)
                await stockTransactionService.createTransaction({
                    txn_type: 'FGRN',
                    item_id: item.stock_item_id,
                    to_warehouse_id: warehouse_id,
                    quantity: item.quantity_produced,
                    lot_number: item.lot_no,
                    serial_number: item.serial_no,
                    reference_doc_type: 'FGRN',
                    reference_doc_id: fgrn.id,
                    created_by: userId
                });
            }
        }

        res.status(201).json({ message: "FGRN created successfully", fgrnId: fgrn.id, fgrn_number: fgrn.fgrn_number });
    } catch (error) {
        console.error("Error creating FGRN:", error);
        res.status(500).json({ error: error.message || "Failed to create FGRN" });
    }
};

exports.getAllFGRNs = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT fg.*, iid.iid_number, jo.jo_number 
            FROM production_fgrns fg
            LEFT JOIN production_internal_issues iid ON fg.iid_id = iid.id
            LEFT JOIN production_job_orders jo ON fg.job_order_id = jo.id
            ORDER BY fg.created_at DESC
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching FGRNs:", error);
        res.status(500).json({ error: "Failed to fetch FGRNs" });
    }
};

exports.getFGRNById = async (req, res) => {
    try {
        const { id } = req.params;
        const [fgRows] = await db.query(`
            SELECT fg.*, iid.iid_number, jo.jo_number 
            FROM production_fgrns fg
            LEFT JOIN production_internal_issues iid ON fg.iid_id = iid.id
            LEFT JOIN production_job_orders jo ON fg.job_order_id = jo.id
            WHERE fg.id = ?
        `, [id]);

        if (fgRows.length === 0) return res.status(404).json({ error: "FGRN not found" });

        const [itemRows] = await db.query(`
            SELECT fgi.*, si.description as item_name 
            FROM production_fgrn_items fgi
            LEFT JOIN stock_items si ON fgi.stock_item_id = si.id
            WHERE fgi.fgrn_id = ?
        `, [id]);

        fgRows[0].items = itemRows;
        res.status(200).json(fgRows[0]);
    } catch (error) {
        console.error("Error fetching FGRN:", error);
        res.status(500).json({ error: "Failed to fetch FGRN" });
    }
};
