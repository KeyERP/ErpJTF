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
                    SELECT d.*, c.customer_name, w.warehouse_code, w.warehouse_name,
                           (CASE WHEN d.invoice_id = i.id OR i.do_id = d.id THEN 1 ELSE 0 END) as is_direct_match
                    FROM delivery_orders d 
                    LEFT JOIN warehouses w ON d.warehouse_id = w.id 
                    LEFT JOIN invoice i ON i.id = ?
                    LEFT JOIN customers c ON COALESCE(d.customer_id, i.customer_id) = c.id
                    WHERE d.deleted_at IS NULL 
                      AND (d.invoice_id = i.id OR i.do_id = d.id OR (d.customer_id = i.customer_id AND i.customer_id IS NOT NULL))
                    ORDER BY is_direct_match DESC, d.id DESC
                `;
                params = [invoice_id];
            } else if (customer_id) {
                query = `
                    SELECT d.*, c.customer_name, w.warehouse_code, w.warehouse_name 
                    FROM delivery_orders d 
                    LEFT JOIN warehouses w ON d.warehouse_id = w.id 
                    LEFT JOIN customers c ON d.customer_id = c.id
                    WHERE d.deleted_at IS NULL AND d.customer_id = ?
                    ORDER BY d.id DESC
                `;
                params = [customer_id];
            } else {
                query = `
                    SELECT d.*, c.customer_name, w.warehouse_code, w.warehouse_name 
                    FROM delivery_orders d 
                    LEFT JOIN warehouses w ON d.warehouse_id = w.id 
                    LEFT JOIN invoice i ON d.invoice_id = i.id
                    LEFT JOIN customers c ON COALESCE(d.customer_id, i.customer_id) = c.id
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

            // 3. Update Invoice Header Status if linked and Generate Balance Orders for remaining quantities
            let totalPending = 0;
            let boId = null;
            let boNumber = null;

            // Collect items with pending quantities from invoice or DO items directly
            let pendingItems = [];

            if (doData.invoice_id) {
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

                if (totalPending > 0) {
                    const [pRows] = await connection.query(
                        "SELECT item_id, item_name, (quantity - delivered_qty) as pending_qty, uom FROM invoice_items WHERE invoice_id = ? AND (quantity - delivered_qty) > 0",
                        [doData.invoice_id]
                    );
                    pendingItems = pRows;
                } else {
                    // Close existing BOs if all fulfilled
                    await connection.query("UPDATE balance_orders SET status = 'Closed' WHERE invoice_id = ?", [doData.invoice_id]);
                }
            } else if (items && Array.isArray(items)) {
                // For direct DOs, calculate pending items from items where ordered_qty > delivered quantity
                for (const item of items) {
                    const orderedQty = parseFloat(item.pending_qty || item.ordered_quantity || 0);
                    const deliveredQty = parseFloat(item.quantity || 0);
                    if (orderedQty > deliveredQty) {
                        const rem = orderedQty - deliveredQty;
                        totalPending += rem;
                        pendingItems.push({
                            item_id: item.item_id,
                            item_name: item.item_name || '',
                            pending_qty: rem,
                            uom: item.uom || ''
                        });
                    }
                }
            }

            // Create a dedicated, sequentially numbered Balance Order if pending items exist
            if (pendingItems.length > 0) {
                // Generate next gapless BO- number with lock
                const [lastBO] = await connection.query(
                    "SELECT bo_number FROM balance_orders WHERE bo_number LIKE 'BO-%' ORDER BY id DESC LIMIT 1 FOR UPDATE"
                );
                let nextBoSeq = 1;
                if (lastBO && lastBO.length > 0) {
                    const match = String(lastBO[0].bo_number).match(/\d+$/);
                    if (match) {
                        nextBoSeq = parseInt(match[0], 10) + 1;
                    }
                }
                boNumber = `BO-${String(nextBoSeq).padStart(6, "0")}`;

                const invIdForBo = doData.invoice_id || doId;
                const [boResult] = await connection.query(
                    "INSERT INTO balance_orders (invoice_id, bo_number, bo_date, status, created_by) VALUES (?, ?, ?, 'Pending', ?)",
                    [invIdForBo, boNumber, new Date().toISOString().slice(0, 10), req.user?.id || null]
                );
                boId = boResult.insertId;

                for (const p of pendingItems) {
                    await connection.query(
                        "INSERT INTO balance_order_items (balance_order_id, item_id, item_name, quantity, uom) VALUES (?, ?, ?, ?, ?)",
                        [boId, p.item_id, p.item_name, p.pending_qty, p.uom]
                    );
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
                LEFT JOIN customers c ON COALESCE(d.customer_id, i.customer_id) = c.id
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
    },

    sendEmailTrigger: async (req, res) => {
        try {
            const { id } = req.params;
            const { pdfBase64 } = req.body;

            const [orders] = await db.query(`
                SELECT d.*, c.customer_name, 
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       i.invoice_number as invoice_number
                FROM delivery_orders d
                LEFT JOIN invoice i ON d.invoice_id = i.id
                LEFT JOIN customers c ON COALESCE(d.customer_id, i.customer_id) = c.id
                WHERE d.id = ?
            `, [id]);

            if (orders.length === 0) {
                return res.status(404).json({ ok: false, message: "Delivery Order not found" });
            }
            const order = orders[0];

            if (!order.customer_email) {
                return res.status(400).json({ ok: false, message: "No email address found for the customer" });
            }

            const [items] = await db.query(`
                SELECT d.*, d.ordered_quantity as ordered_qty, s.description as item_name, s.stock_number 
                FROM delivery_order_items_detail d
                LEFT JOIN stock_items s ON d.item_id = s.id
                WHERE d.delivery_order_id = ?
            `, [id]);

            const attachments = [];
            if (pdfBase64) {
                const base64Data = pdfBase64.split(',').pop();
                attachments.push({
                    filename: `DeliveryOrder_${order.do_number || id}.pdf`,
                    content: Buffer.from(base64Data, 'base64'),
                    contentType: 'application/pdf'
                });
            }

            const htmlContent = `
                <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; background-color: #ffffff;">
                    <div style="text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 20px;">
                        <h2 style="margin: 0; color: #1e293b; font-size: 22px;">VIS ERP SYSTEM</h2>
                        <p style="margin: 4px 0 0 0; color: #2563eb; font-weight: bold; font-size: 14px;">DELIVERY ORDER #${order.do_number || id}</p>
                    </div>

                    <div style="margin-bottom: 20px;">
                        <p style="font-size: 14px; color: #334155; margin: 0;"><strong>Customer:</strong> ${order.customer_name || 'Valued Customer'}</p>
                        ${order.customer_address ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">${order.customer_address}</p>` : ''}
                        ${order.customer_tel ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">Tel: ${order.customer_tel}</p>` : ''}
                        ${order.invoice_number ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #2563eb;">Ref Invoice #: <strong>${order.invoice_number}</strong></p>` : ''}
                    </div>

                    <p style="font-size: 14px; color: #334155;">Dear ${order.customer_name || 'Customer'},</p>
                    <p style="font-size: 14px; color: #334155; line-height: 1.5;">Please find attached the official Delivery Order document for your reference.</p>

                    ${items && items.length > 0 ? `
                    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                        <thead>
                            <tr style="background-color: #1e293b; color: #ffffff; text-align: left; font-size: 12px;">
                                <th style="padding: 10px;">Item Description</th>
                                <th style="padding: 10px;">Stock No</th>
                                <th style="padding: 10px; text-align: right;">Quantity</th>
                                <th style="padding: 10px;">Unit</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${items.map(item => `
                                <tr style="border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #334155;">
                                    <td style="padding: 10px; font-weight: 500;">${item.item_name || item.item_id}</td>
                                    <td style="padding: 10px; color: #64748b;">${item.stock_number || '-'}</td>
                                    <td style="padding: 10px; text-align: right; font-weight: bold; color: #2563eb;">${item.quantity || item.ordered_quantity || 0}</td>
                                    <td style="padding: 10px;">${item.uom || 'Each'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    ` : ''}

                    <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; text-align: center;">
                        <p style="margin: 0; font-size: 12px; color: #94a3b8;">Thank you for your business!</p>
                        <p style="margin: 4px 0 0 0; font-size: 11px; color: #cbd5e1;">VIS ERP System &bull; Intelligent Enterprise Solutions</p>
                    </div>
                </div>
            `;

            const MailService = require("../../../utils/mail.service");
            const emailResult = await MailService.sendEmail({
                to: order.customer_email,
                subject: `Delivery Order #${order.do_number || id} - VIS ERP SYSTEM`,
                html: htmlContent,
                attachments: attachments
            });

            const isSuccess = typeof emailResult === 'boolean' ? emailResult : (emailResult && emailResult.success);

            if (isSuccess) {
                res.json({ ok: true, success: true, message: `Delivery Order email sent to ${order.customer_email}` });
            } else {
                const errMsg = (typeof emailResult === 'object' && emailResult?.error) 
                    ? emailResult.error 
                    : `Failed to send email to ${order.customer_email}`;
                res.status(400).json({ ok: false, message: errMsg });
            }
        } catch (err) {
            console.error("SEND DELIVERY ORDER EMAIL ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Failed to send Delivery Order email",
            });
        }
    }
};

module.exports = DeliveryOrderController;
