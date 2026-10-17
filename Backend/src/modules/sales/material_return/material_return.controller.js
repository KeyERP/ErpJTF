const { makeBaseController } = require("../../master/_shared/base.controller");
const MaterialReturnModel = require("./material_return.model");
const MaterialReturnItemsModel = require("./material_return_items.model");
const stockTransactionService = require("../../inventory/stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

const baseController = makeBaseController(MaterialReturnModel);

const MaterialReturnController = {
    ...baseController,

    list: async (req, res) => {
        try {
            let agentId = req.user?.agent_id || req.query.agent_id;
            let isAgent = req.user?.role?.toLowerCase() === 'agent' || Boolean(agentId);

            if (!isAgent && req.user?.id) {
                const [agtRows] = await db.query("SELECT id FROM agents WHERE user_id = ? AND deleted_at IS NULL LIMIT 1", [req.user.id]);
                if (agtRows && agtRows.length > 0) {
                    isAgent = true;
                    agentId = agtRows[0].id;
                }
            }

            let agentFilter = "";
            const params = [];
            if (isAgent) {
                const targetUserId = req.user?.id || 0;
                const targetAgentId = agentId || 0;
                agentFilter = `
                    AND (
                        r.created_by = ? 
                        OR i.created_by = ? 
                        OR r.created_by = (SELECT user_id FROM agents WHERE id = ?)
                        OR i.created_by = (SELECT user_id FROM agents WHERE id = ?)
                        OR r.warehouse_id IN (
                            SELECT aw.warehouse_id FROM agent_warehouses aw 
                            JOIN warehouses w ON aw.warehouse_id = w.id
                            WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                              AND LOWER(w.warehouse_code) != 'rtwh'
                              AND LOWER(w.warehouse_name) != 'retail warehouse'
                        )
                        OR r.do_id IN (
                            SELECT d.id FROM delivery_orders d 
                            WHERE d.created_by = ? 
                               OR d.warehouse_id IN (
                                   SELECT aw.warehouse_id FROM agent_warehouses aw 
                                   JOIN warehouses w ON aw.warehouse_id = w.id
                                   WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                                     AND LOWER(w.warehouse_code) != 'rtwh'
                                     AND LOWER(w.warehouse_name) != 'retail warehouse'
                               )
                        )
                    )
                `;
                params.push(targetUserId, targetUserId, targetAgentId, targetAgentId, targetAgentId, targetUserId, targetUserId, targetAgentId, targetUserId);
            } else if (req.query.created_by) {
                agentFilter = " AND (r.created_by = ? OR i.created_by = ?)";
                params.push(req.query.created_by, req.query.created_by);
            }

            const [rows] = await db.query(`
                SELECT r.*, i.invoice_number, c.customer_name
                FROM material_returns r
                LEFT JOIN invoice i ON r.invoice_id = i.id
                LEFT JOIN customers c ON (r.customer_id = c.id OR i.customer_id = c.id)
                WHERE r.deleted_at IS NULL ${agentFilter}
                ORDER BY r.id DESC
            `, params);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET RETURNS LIST ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...returnData } = req.body;
            returnData.created_by = req.user?.id || null;

            // 0. Pre-validate Items
            if (!items || !Array.isArray(items) || items.length === 0) {
                throw new Error("At least one return item is required.");
            }

            for (const item of items) {
                const qty = parseFloat(item.quantity);
                if (isNaN(qty) || qty <= 0) {
                    throw new Error(`Return quantity must be greater than 0 for "${item.item_name || 'Item ' + item.item_id}"`);
                }

                // If linked to an invoice, enforce return quantity limit
                if (returnData.invoice_id) {
                    const [invRows] = await connection.query(
                        "SELECT quantity, IFNULL(returned_qty, 0) as returned_qty, item_name FROM invoice_items WHERE invoice_id = ? AND item_id = ?",
                        [returnData.invoice_id, item.item_id]
                    );
                    if (invRows.length > 0) {
                        const invoicedQty = parseFloat(invRows[0].quantity) || 0;
                        const alreadyReturned = parseFloat(invRows[0].returned_qty) || 0;
                        const availableToReturn = Math.max(0, invoicedQty - alreadyReturned);

                        if (qty > availableToReturn) {
                            throw new Error(`Return quantity (${qty}) cannot exceed remaining returnable quantity (${availableToReturn}) for "${invRows[0].item_name || item.item_name || 'Item ' + item.item_id}"`);
                        }
                    }
                }
            }

            // 1. Create Return Header
            const result = await MaterialReturnModel.create(returnData);
            const returnId = result.insertId || result.id;

            if (!returnId) throw new Error("Failed to create material return header");

            // 2. Process Items
            for (const item of items) {
                // a) Create Detail
                await MaterialReturnItemsModel.create({
                    ...item,
                    return_id: returnId
                });

                // b) Update Invoice tracking (returned_qty)
                if (returnData.invoice_id) {
                    await connection.query(
                        "UPDATE invoice_items SET returned_qty = IFNULL(returned_qty, 0) + ? WHERE invoice_id = ? AND item_id = ?",
                        [item.quantity, returnData.invoice_id, item.item_id]
                    );
                }

                // c) Record Stock Movement (Stock In) & Update Stock Balances
                await connection.query(
                    "INSERT INTO stock_ledger (item_id, warehouse_id, transaction_type, quantity, reference_doc_type, reference_doc_id, created_by) VALUES (?, ?, 'RETURN', ?, 'Return', ?, ?)",
                    [item.item_id, returnData.warehouse_id || null, item.quantity, returnId, req.user?.id || null]
                );

                if (returnData.warehouse_id) {
                    await stockTransactionService.createTransaction({
                        txn_type: 'RETURN',
                        item_id: item.item_id,
                        to_warehouse_id: returnData.warehouse_id,
                        quantity: item.quantity,
                        reference_doc_type: 'Return',
                        reference_doc_id: returnId,
                        created_by: req.user?.id || null
                    }, { connection });
                }
            }

            // 3. Automatically Create Credit Note (Reverse Logistics)
            let customerCode = null;
            if (returnData.customer_id) {
                const [cust] = await connection.query("SELECT customer_code FROM customers WHERE id = ?", [returnData.customer_id]);
                if (cust.length > 0) customerCode = cust[0].customer_code;
            }
            let invoiceNo = null;
            if (returnData.invoice_id) {
                const [inv] = await connection.query("SELECT invoice_number FROM invoice WHERE id = ?", [returnData.invoice_id]);
                if (inv.length > 0) invoiceNo = inv[0].invoice_number;
            }

            const creditNoteNo = `CN-RET-${returnId}-${Date.now().toString().slice(-4)}`;
            const [cnResult] = await connection.query(
                "INSERT INTO credit_notes (customer_code, invoice_no, linked_invoice_id, return_id, credit_note_no, grand_total, created_by, credit_note_date, reference_no, reference_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [
                    customerCode,
                    invoiceNo,
                    returnData.invoice_id || null,
                    returnId,
                    creditNoteNo,
                    returnData.total_amount || 0,
                    req.user?.id || null,
                    new Date().toISOString().slice(0, 10),
                    result.return_number || returnData.return_number || `MR-${returnId}`,
                    'Material Return'
                ]
            );

            const cnId = cnResult.insertId;
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    // Find the unit price from the invoice
                    let price = 0;
                    if (returnData.invoice_id) {
                        const [invItem] = await connection.query(
                            "SELECT price FROM invoice_items WHERE invoice_id = ? AND item_id = ? LIMIT 1",
                            [returnData.invoice_id, item.item_id]
                        );
                        if (invItem.length > 0) {
                            price = Number(invItem[0].price);
                        }
                    }

                    // Get item name
                    let itemName = item.item_name;
                    if (!itemName) {
                        const [stock] = await connection.query("SELECT description FROM stock_items WHERE id = ? LIMIT 1", [item.item_id]);
                        if (stock.length > 0) {
                            itemName = stock[0].description;
                        }
                    }

                    await connection.query(
                        "INSERT INTO credit_note_items (credit_note_id, item_id, item_name, quantity, uom, price) VALUES (?, ?, ?, ?, ?, ?)",
                        [
                            cnId,
                            item.item_id,
                            itemName || null,
                            item.quantity,
                            item.uom || null,
                            price
                        ]
                    );
                }
            }




            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Material Return processed, stock updated, and Credit Note issued successfully",
                id: returnId,
                return_number: result.return_number || returnData.return_number,
                credit_note_id: cnResult.insertId
            });


        } catch (err) {
            await connection.rollback();
            console.error("CREATE MATERIAL RETURN ERROR:", err);
            res.status(400).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            let agentFilter = "";
            const params = [id];
            if (req.user?.role === 'agent') {
                agentFilter = " AND (r.created_by = ? OR i.created_by = ?)";
                params.push(req.user.id, req.user.id);
            }

            const [returns] = await db.query(`
                SELECT r.*, c.customer_name, c.tin_number as customer_tin,
                       CONCAT(IFNULL(c.customer_address_line1,''), ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       i.invoice_number,
                       d.do_number,
                       d.do_date,
                       d.vehicle_number,
                       rw.warehouse_code as warehouse_code,
                       rw.warehouse_name as warehouse_name,
                       iw.warehouse_code as issued_warehouse_code,
                       iw.warehouse_name as issued_warehouse_name
                FROM material_returns r
                LEFT JOIN invoice i ON r.invoice_id = i.id
                LEFT JOIN delivery_orders d ON (r.do_id = d.id OR (r.do_id IS NULL AND i.id = d.invoice_id))
                LEFT JOIN customers c ON (r.customer_id = c.id OR i.customer_id = c.id OR d.customer_id = c.id)
                LEFT JOIN warehouses rw ON r.warehouse_id = rw.id
                LEFT JOIN warehouses iw ON d.warehouse_id = iw.id
                WHERE r.id = ? AND r.deleted_at IS NULL ${agentFilter}
                LIMIT 1
            `, params);
            
            if (returns.length === 0) {
                return res.status(404).json({ message: "Material Return not found" });
            }
            const ret = returns[0];
            const [items] = await db.query(`
                SELECT m.*, s.description as item_name, s.stock_number,
                       m.quantity as received_qty,
                       IFNULL(ii.quantity, m.quantity) as issued_qty
                FROM material_return_items m
                LEFT JOIN stock_items s ON m.item_id = s.id
                LEFT JOIN material_returns r ON m.return_id = r.id
                LEFT JOIN invoice_items ii ON r.invoice_id = ii.invoice_id AND m.item_id = ii.item_id
                WHERE m.return_id = ?
            `, [id]);
            res.json({ ...ret, items });
        } catch (err) {
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = MaterialReturnController;
