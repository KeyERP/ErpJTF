const { makeBaseController } = require("../../master/_shared/base.controller");
const DeliveryOrderModel = require("./delivery_order.model");
const DeliveryOrderItemsModel = require("./delivery_order_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(DeliveryOrderModel);

const DeliveryOrderController = {
    ...baseController,

    // Override create to handle master-detail, fulfillment tracking, and stock ledger
    list: async (req, res) => {
        try {
            const { invoice_id, customer_id } = req.query;
            let query = "";
            let params = [];

            if (invoice_id) {
                query = `
                    SELECT d.*, w.warehouse_code, w.warehouse_name,
                           (CASE WHEN d.invoice_id = i.id OR i.do_id = d.id THEN 1 ELSE 0 END) as is_direct_match
                    FROM delivery_orders d 
                    LEFT JOIN warehouses w ON d.warehouse_id = w.id 
                    LEFT JOIN invoice i ON i.id = ?
                    WHERE d.deleted_at IS NULL 
                      AND (d.invoice_id = i.id OR i.do_id = d.id OR (d.customer_id = i.customer_id AND i.customer_id IS NOT NULL))
                    ORDER BY is_direct_match DESC, d.id DESC
                `;
                params = [invoice_id];
            } else if (customer_id) {
                query = `
                    SELECT d.*, w.warehouse_code, w.warehouse_name 
                    FROM delivery_orders d 
                    LEFT JOIN warehouses w ON d.warehouse_id = w.id 
                    WHERE d.deleted_at IS NULL AND d.customer_id = ?
                    ORDER BY d.id DESC
                `;
                params = [customer_id];
            } else {
                query = `
                    SELECT d.*, w.warehouse_code, w.warehouse_name 
                    FROM delivery_orders d 
                    LEFT JOIN warehouses w ON d.warehouse_id = w.id 
                    WHERE d.deleted_at IS NULL 
                    ORDER BY d.id DESC
                `;
            }

            const [rows] = await db.query(query, params);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET DO LIST ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...doData } = req.body;

            // Clean up foreign keys that might be empty strings
            if (doData.invoice_id === "") doData.invoice_id = null;
            if (doData.dispatch_note_id === "") doData.dispatch_note_id = null;

            // Prepare payload for DB insert (omit non-DB fields)
            const dbPayload = { ...doData };
            delete dbPayload.balance_order_id;
            // demand_request_id IS in the schema, keep it!

            // Generate DO number depending on type:
            // Type 1: Usual Delivery Order (prefix "DO-")
            // Type 2: Agent Delivery Order (prefix "AGDO-")
            const prefix = doData.demand_request_id ? "AGDO-" : "DO-";
            const [lastDO] = await connection.query(
                "SELECT do_number FROM delivery_orders WHERE do_number LIKE ? ORDER BY id DESC LIMIT 1 FOR UPDATE",
                [`${prefix}%`]
            );

            let nextSeq = 1;
            if (lastDO && lastDO.length > 0) {
                const currentVal = String(lastDO[0].do_number);
                const match = currentVal.match(/\d+$/);
                if (match) {
                    nextSeq = parseInt(match[0], 10) + 1;
                }
            }
            const doNumber = `${prefix}${String(nextSeq).padStart(6, "0")}`;
            dbPayload.do_number = doNumber;

            // 1. Create DO Header
            // We use the model for generation but handle linkage here
            const result = await DeliveryOrderModel.create(dbPayload, { connection });
            const doId = result.insertId || result.id;
            if (!doId) throw new Error("Failed to create delivery order header");

            // 2. Process Items and update Invoice tracking
            if (items && Array.isArray(items)) {
                // Adjust stock availability for all items to match available warehouse stock
                if (!doData.dispatch_note_id) {
                    if (!doData.warehouse_id) {
                        throw new Error("Warehouse is required for stock dispatch");
                    }
                    for (const item of items) {
                        if (!item.item_id) continue;
                        const [stockRows] = await connection.query(
                            "SELECT IFNULL(qty_on_hand, 0) as qty FROM stock_balances WHERE item_id = ? AND warehouse_id = ? FOR UPDATE",
                            [item.item_id, doData.warehouse_id]
                        );
                        const available = stockRows.length > 0 ? parseFloat(stockRows[0].qty) : 0;
                        if (available < parseFloat(item.quantity)) {
                            item.quantity = available;
                        }
                    }
                }

                for (const item of items) {
                    // a) Create DO Item Detail
                    const { invoice_item_id, dispatch_note_item_id, balance_order_item_id, pending_qty, item_name, ...dbItem } = item;
                    await DeliveryOrderItemsModel.create({
                        ...dbItem,
                        ordered_quantity: item.pending_qty || item.quantity || 0,
                        delivery_order_id: doId
                    }, { connection });

                    // b) If linked to an invoice, update delivered quantity
                    if (item.invoice_item_id) {
                        await connection.query(
                            "UPDATE invoice_items SET delivered_qty = delivered_qty + ? WHERE id = ?",
                            [item.quantity, item.invoice_item_id]
                        );
                    }

                    // b2) If linked to a dispatch note, update delivered quantity
                    if (item.dispatch_note_item_id) {
                        await connection.query(
                            "UPDATE dispatch_note_items SET delivered_qty = delivered_qty + ? WHERE id = ?",
                            [item.quantity, item.dispatch_note_item_id]
                        );
                    }
                    
                    // b3) If linked to a balance order, update delivered quantity
                    if (item.balance_order_item_id) {
                        await connection.query(
                            "UPDATE balance_order_items SET delivered_qty = delivered_qty + ? WHERE id = ?",
                            [item.quantity, item.balance_order_item_id]
                        );

                        // Also update the parent invoice item's delivered_qty to keep fulfillment in sync
                        if (doData.invoice_id) {
                            await connection.query(
                                "UPDATE invoice_items SET delivered_qty = delivered_qty + ? WHERE invoice_id = ? AND item_id = ?",
                                [item.quantity, doData.invoice_id, item.item_id]
                            );
                        }
                    }

                    // c) Record Stock Movement (Stock Out)
                    // Skip if from Dispatch Note (stock already moved at DN stage).
                    // Skip also if from Demand Request (stock is moved here for the demand fulfilment).
                    if (!doData.dispatch_note_id) {
                        await connection.query(
                            "INSERT INTO stock_ledger (item_id, warehouse_id, transaction_type, quantity, reference_doc_type, reference_doc_id, created_by) VALUES (?, ?, 'OUT', ?, 'DO', ?, ?)",
                            [item.item_id, doData.warehouse_id || null, item.quantity, doId, req.user?.id || null]
                        );

                        // Deduct from stock_balances
                        await connection.query(
                            "UPDATE stock_balances SET qty_on_hand = qty_on_hand - ? WHERE item_id = ? AND warehouse_id = ?",
                            [item.quantity, item.item_id, doData.warehouse_id]
                        );
                    } else {
                        console.log(`DO ${doId} created from DN ${doData.dispatch_note_id}. Skipping redundant stock OUT.`);
                    }
                }
            }

            // 2b. If this DO was created from a Demand Request, mark the request as Processing
            if (doData.demand_request_id) {
                await connection.query(
                    "UPDATE dd_requests SET status = 'Processing', updated_by = ? WHERE id = ? AND status = 'Approved'",
                    [req.user?.id || null, doData.demand_request_id]
                );
            }

            // 3. Update Invoice Header Status if linked
            let totalPending = 0;
            let boId = null;
            let boNumber = null;

            if (doData.invoice_id) {
                // ... (existing invoice fulfillment logic)
                const [remaining] = await connection.query(
                    "SELECT SUM(quantity - delivered_qty) as total_pending FROM invoice_items WHERE invoice_id = ?",
                    [doData.invoice_id]
                );

                totalPending = remaining[0].total_pending || 0;
                let newStatus = 'Partial';
                if (totalPending <= 0) {
                    newStatus = 'Fulfilled';
                }

                await connection.query(
                    "UPDATE invoice SET delivery_status = ? WHERE id = ?",
                    [newStatus, doData.invoice_id]
                );

                // --- AUTO-GENERATE BALANCE ORDER FOR REMAINING ---
                if (totalPending > 0) {
                    const [pendingRows] = await connection.query(
                        "SELECT item_id, item_name, (quantity - delivered_qty) as pending_qty, uom FROM invoice_items WHERE invoice_id = ? AND (quantity - delivered_qty) > 0",
                        [doData.invoice_id]
                    );

                    if (pendingRows.length > 0) {
                        // Check if BO already exists for this invoice
                        const [existingBO] = await connection.query("SELECT id, bo_number FROM balance_orders WHERE invoice_id = ? AND status != 'Closed'", [doData.invoice_id]);

                        if (existingBO.length > 0) {
                            boId = existingBO[0].id;
                            boNumber = existingBO[0].bo_number;
                            // Update existing BO Items (delete and re-insert is simplest for auto-gen)
                            await connection.query("DELETE FROM balance_order_items WHERE balance_order_id = ?", [boId]);
                        } else {
                            // Create New BO Header
                            boNumber = `BO_${doData.invoice_id}_${Date.now().toString().slice(-4)}`;
                            const [boResult] = await connection.query(
                                "INSERT INTO balance_orders (invoice_id, bo_number, bo_date, status, created_by) VALUES (?, ?, ?, 'Pending', ?)",
                                [doData.invoice_id, boNumber, new Date().toISOString().slice(0, 10), req.user?.id || null]
                            );
                            boId = boResult.insertId;
                        }

                        // Insert BO Items
                        for (const p of pendingRows) {
                            await connection.query(
                                "INSERT INTO balance_order_items (balance_order_id, item_id, item_name, quantity, uom) VALUES (?, ?, ?, ?, ?)",
                                [boId, p.item_id, p.item_name, p.pending_qty, p.uom]
                            );
                        }
                    }
                } else {
                    // Close any existing BO if all fulfilled
                    await connection.query("UPDATE balance_orders SET status = 'Closed' WHERE invoice_id = ?", [doData.invoice_id]);
                }
            }

            // 4. Update Dispatch Note Status if linked
            if (doData.dispatch_note_id) {
                const [dnRemaining] = await connection.query(
                    "SELECT SUM(quantity - delivered_qty) as total_pending FROM dispatch_note_items WHERE dispatch_note_id = ?",
                    [doData.dispatch_note_id]
                );

                const dnTotalPending = dnRemaining[0].total_pending || 0;
                let dnNewStatus = 'Partial';
                if (dnTotalPending <= 0) {
                    dnNewStatus = 'Fulfilled';
                }

                await connection.query(
                    "UPDATE dispatch_notes SET status = ? WHERE id = ?",
                    [dnNewStatus, doData.dispatch_note_id]
                );
            }

            // 5. Update Balance Order Status if linked
            if (doData.balance_order_id) {
                const [boRemaining] = await connection.query(
                    "SELECT SUM(quantity - delivered_qty) as total_pending FROM balance_order_items WHERE balance_order_id = ?",
                    [doData.balance_order_id]
                );

                const boTotalPending = boRemaining[0].total_pending || 0;
                let boNewStatus = 'Partial';
                if (boTotalPending <= 0) {
                    boNewStatus = 'Fulfilled';
                }

                await connection.query(
                    "UPDATE balance_orders SET status = ? WHERE id = ?",
                    [boNewStatus, doData.balance_order_id]
                );
            }
            if (boNumber) {
                await connection.query(
                    "UPDATE delivery_orders SET bo_number = ? WHERE id = ?",
                    [boNumber, doId]
                );
            }

            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Delivery Order created and stock issued successfully",
                id: doId,
                do_number: result.do_number || doData.do_number,
                total_pending: totalPending,
                bo_id: boId || null,
                bo_number: boNumber || null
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

            const [orders] = await db.query(`
                SELECT d.*, c.customer_name, c.tin_number as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       i.invoice_number as invoice_number, i.invoice_date as invoice_date,
                       u.name as creator_name
                FROM delivery_orders d
                LEFT JOIN invoice i ON d.invoice_id = i.id
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN users u ON d.created_by = u.id
                WHERE d.id = ?
            `, [id]);
            
            if (orders.length === 0) {
                return res.status(404).json({ message: "Delivery Order not found" });
            }
            const order = orders[0];

            // Fetch items with names
            const [items] = await db.query(`
                SELECT d.*, d.ordered_quantity as ordered_qty, s.description as item_name, s.stock_number 
                FROM delivery_order_items_detail d
                LEFT JOIN stock_items s ON d.item_id = s.id
                WHERE d.delivery_order_id = ?
            `, [id]);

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
