const grnModel = require("./grn.model");
const grnItemsModel = require("./grn_items.model");
const grnBatchesModel = require("./grn_batches.model");
const grnSerialsModel = require("./grn_serials.model");
const stockTransactionService = require("../stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

exports.createGRN = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { supplier_id, warehouse_id, po_number, grn_date, items, status } = req.body;
        const userId = req.user ? req.user.id : null;

        if (items && items.length > 9) {
            await connection.rollback();
            connection.release();
            return res.status(400).json({ error: "A maximum of 9 items are allowed per GRN." });
        }

        // 1. Create Header
        const grn = await grnModel.create({
            supplier_id,
            warehouse_id,
            po_number,
            grn_date,
            status: status || 1, // Default Draft
            created_by: userId
        }, { connection });

        const grnId = grn.id;

        // 2. Process Items
        if (items && items.length > 0) {
            for (const item of items) {
                // Validate item quantity vs batches
                if (item.batches && item.batches.length > 0) {
                    const totalBatchQty = item.batches.reduce((sum, b) => sum + parseFloat(b.quantity || 0), 0);
                    if (Math.abs(totalBatchQty - parseFloat(item.quantity)) > 0.001) {
                        throw new Error(`Total batch quantity (${totalBatchQty}) for item ${item.item_name || item.item_id} does not match item quantity (${item.quantity})`);
                    }
                }

                const grnItem = await grnItemsModel.create({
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
                }, { connection });

                // 3. Process Batches
                if (item.batches && item.batches.length > 0) {
                    for (const batch of item.batches) {
                        // Validate serials count vs batch quantity
                        if (batch.serials && batch.serials.length > 0) {
                            if (batch.serials.length !== Math.round(batch.quantity)) {
                                throw new Error(`Number of serials (${batch.serials.length}) for batch ${batch.batch_number} does not match batch quantity (${batch.quantity})`);
                            }

                            // Check global uniqueness of serials
                            const serialNumbers = batch.serials.map(s => typeof s === 'string' ? s : s.serial_number);
                            const [existingSerials] = await connection.query(
                                "SELECT serial_number FROM stock_balances WHERE serial_number IN (?) AND qty_on_hand > 0",
                                [serialNumbers]
                            );

                            if (existingSerials.length > 0) {
                                throw new Error(`The following serial numbers already exist in the system: ${existingSerials.map(s => s.serial_number).join(', ')}`);
                            }
                        }

                        const grnBatch = await grnBatchesModel.create({
                            grn_item_id: grnItem.id,
                            batch_number: batch.batch_number,
                            quantity: batch.quantity,
                            expiry_date: batch.expiry_date
                        }, { connection });

                        // 4. Process Serials
                        if (batch.serials && batch.serials.length > 0) {
                            // Bulk insert serials
                            const serialData = batch.serials.map(s => [
                                grnBatch.id,
                                typeof s === 'string' ? s : s.serial_number
                            ]);

                            await connection.query(
                                "INSERT INTO grn_item_serials (grn_batch_id, serial_number) VALUES ?",
                                [serialData]
                            );
                        }
                    }
                }
            }
        }

        // 5. If Status is Approved/Posted (2 or 3), Update Stock and PO
        if (status === 2 || status === 3) {
            for (const item of items) {
                if (item.batches && item.batches.length > 0) {
                    for (const batch of item.batches) {
                        if (batch.serials && batch.serials.length > 0) {
                            // Individual transactions for each serial number (stock_balances requires this)
                            for (const serial of batch.serials) {
                                const sn = typeof serial === 'string' ? serial : serial.serial_number;
                                await stockTransactionService.createTransaction({
                                    txn_type: 'GRN',
                                    item_id: item.item_id,
                                    to_warehouse_id: warehouse_id,
                                    to_location_id: item.location_id,
                                    quantity: 1,
                                    lot_number: batch.batch_number,
                                    serial_number: sn,
                                    expiry_date: batch.expiry_date,
                                    reference_doc_type: 'GRN',
                                    reference_doc_id: grnId,
                                    created_by: userId
                                }, { connection });
                            }
                        } else {
                            // Batch transaction
                            await stockTransactionService.createTransaction({
                                txn_type: 'GRN',
                                item_id: item.item_id,
                                to_warehouse_id: warehouse_id,
                                to_location_id: item.location_id,
                                quantity: batch.quantity,
                                lot_number: batch.batch_number,
                                expiry_date: batch.expiry_date,
                                reference_doc_type: 'GRN',
                                reference_doc_id: grnId,
                                created_by: userId
                            }, { connection });
                        }
                    }
                } else {
                    // Fallback to item-level (if no batches provided)
                    await stockTransactionService.createTransaction({
                        txn_type: 'GRN',
                        item_id: item.item_id,
                        to_warehouse_id: warehouse_id,
                        to_location_id: item.location_id,
                        quantity: item.quantity,
                        lot_number: item.lot_number || item.batch_number,
                        serial_number: item.serial_number,
                        expiry_date: item.expiry_date,
                        reference_doc_type: 'GRN',
                        reference_doc_id: grnId,
                        created_by: userId
                    }, { connection });
                }
            }

            // Update PO Status if applicable
            if (po_number) {
                await connection.query(
                    "UPDATE srm2_purchase_orders SET status = 'Received' WHERE po_number = ?",
                    [po_number]
                );
            }
        }

        await connection.commit();
        res.status(201).json({ message: "GRN created successfully", grnId });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Error creating GRN:", error);
        res.status(500).json({ error: error.message || "Failed to create GRN" });
    } finally {
        if (connection) connection.release();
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
            SELECT g.*, s.supplier_name, COALESCE(s.business_registration_number, s.supplier_vat_number) as supplier_tin, 
                   CONCAT(s.supplier_address_line1, ', ', IFNULL(s.supplier_address_line2, '')) as supplier_address, 
                   s.supplier_email, s.supplier_mobile_number as supplier_tel,
                   COALESCE(w.warehouse_name, IF(g.grn_number LIKE 'RET-%', 'Retail Warehouse', 'Main Warehouse')) as warehouse_name
            FROM grn_header g
            LEFT JOIN suppliers s ON g.supplier_id = s.id
            LEFT JOIN warehouses w ON g.warehouse_id = w.id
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

        // Fetch batches and serials for each item
        for (const item of items) {
            const [batches] = await db.query(`
                SELECT * FROM grn_item_batches WHERE grn_item_id = ?
            `, [item.id]);

            for (const batch of batches) {
                const [serials] = await db.query(`
                    SELECT serial_number FROM grn_item_serials WHERE grn_batch_id = ?
                `, [batch.id]);
                batch.serials = serials.map(s => s.serial_number);
            }
            item.batches = batches;
        }
        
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
            // Prevent duplicate stock additions if transactions were already recorded for this GRN
            const [existingTxns] = await db.query(
                "SELECT id FROM stock_transactions WHERE reference_doc_type = 'GRN' AND reference_doc_id = ?",
                [id]
            );

            if (!existingTxns || existingTxns.length === 0) {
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
        }

        res.status(200).json({ message: "GRN status updated successfully" });
    } catch (error) {
        console.error("Error updating GRN status:", error);
        res.status(500).json({ error: "Failed to update GRN status" });
    }
};
