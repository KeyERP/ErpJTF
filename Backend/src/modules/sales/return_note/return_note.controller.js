const { makeBaseController } = require("../../master/_shared/base.controller");
const ReturnNoteModel = require("./return_note.model");
const ReturnNoteItemsModel = require("./return_note_items.model");
const stockTransactionService = require("../../inventory/stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

const baseController = makeBaseController(ReturnNoteModel);

const ReturnNoteController = {
    ...baseController,

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...rnData } = req.body;
            rnData.created_by = req.user?.id || null;

            // 1. Create Return Note Header
            const result = await ReturnNoteModel.create(rnData);
            const returnNoteId = result.insertId || result.id;
            if (!returnNoteId) throw new Error("Failed to create return note header");

            // 2. Process Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    // a) Create Detail
                    await ReturnNoteItemsModel.create({
                        return_note_id: returnNoteId,
                        item_id: item.item_id,
                        item_name: item.item_name || "",
                        quantity: item.quantity,
                        uom: item.uom || ""
                    });

                    // b) Update returned_qty in dispatch_note_items
                    if (rnData.dispatch_note_id) {
                        await connection.query(
                            "UPDATE dispatch_note_items SET returned_qty = COALESCE(returned_qty, 0) + ? WHERE dispatch_note_id = ? AND item_id = ?",
                            [item.quantity, rnData.dispatch_note_id, item.item_id]
                        );
                    }

                    // c) Record Stock Movement (Stock In - Return) & Update Stock Balances
                    await connection.query(
                        "INSERT INTO stock_ledger (item_id, warehouse_id, transaction_type, quantity, reference_doc_type, reference_doc_id, created_by) VALUES (?, ?, 'RETURN', ?, 'Return Note', ?, ?)",
                        [item.item_id, rnData.warehouse_id || null, item.quantity, returnNoteId, req.user?.id || null]
                    );

                    if (rnData.warehouse_id) {
                        await stockTransactionService.createTransaction({
                            txn_type: 'RETURN',
                            item_id: item.item_id,
                            to_warehouse_id: rnData.warehouse_id,
                            quantity: item.quantity,
                            reference_doc_type: 'Return Note',
                            reference_doc_id: returnNoteId,
                            created_by: req.user?.id || null
                        }, { connection });
                    }
                }
            }

            // 3. Update Dispatch Note Status if all items are fully handled (invoiced + returned >= dispatched)
            if (rnData.dispatch_note_id) {
                const [dnItems] = await connection.query(
                    "SELECT SUM(quantity) as total_qty, SUM(COALESCE(invoiced_qty, 0)) as total_invoiced, SUM(COALESCE(returned_qty, 0)) as total_returned FROM dispatch_note_items WHERE dispatch_note_id = ?",
                    [rnData.dispatch_note_id]
                );
                if (dnItems.length > 0) {
                    const { total_qty, total_invoiced, total_returned } = dnItems[0];
                    const total_handled = Number(total_invoiced || 0) + Number(total_returned || 0);
                    const status = total_handled >= Number(total_qty || 0) ? 'Fulfilled' : (total_handled > 0 ? 'Partial' : 'Open');
                    await connection.query("UPDATE dispatch_notes SET status = ? WHERE id = ?", [status, rnData.dispatch_note_id]);
                }
            }

            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Return Note created and stock returned successfully",
                id: returnNoteId,
                rn_number: result.rn_number || rnData.rn_number
            });

        } catch (err) {
            await connection.rollback();
            console.error("CREATE RETURN NOTE ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    list: async (req, res) => {
        try {
            let agentFilter = "";
            const params = [];
            if (req.user?.role === 'agent') {
                agentFilter = " AND (rn.created_by = ? OR dn.created_by = ?)";
                params.push(req.user.id, req.user.id);
            } else if (req.query.created_by) {
                agentFilter = " AND (rn.created_by = ? OR dn.created_by = ?)";
                params.push(req.query.created_by, req.query.created_by);
            } else if (req.query.agent_id) {
                agentFilter = " AND (rn.created_by = (SELECT user_id FROM agents WHERE id = ?) OR dn.created_by = (SELECT user_id FROM agents WHERE id = ?))";
                params.push(req.query.agent_id, req.query.agent_id);
            }

            const [rows] = await db.query(`
                SELECT rn.*, e.employee_fullname as employee_name, dn.dn_number as dispatch_note_number, w.warehouse_name
                FROM return_notes rn
                LEFT JOIN employees e ON rn.employee_id = e.id
                LEFT JOIN dispatch_notes dn ON rn.dispatch_note_id = dn.id
                LEFT JOIN warehouses w ON rn.warehouse_id = w.id
                WHERE rn.deleted_at IS NULL ${agentFilter}
                ORDER BY rn.id DESC
            `, params);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("LIST RETURN NOTES ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            let agentFilter = "";
            const params = [id];
            if (req.user?.role === 'agent') {
                agentFilter = " AND (rn.created_by = ? OR dn.created_by = ?)";
                params.push(req.user.id, req.user.id);
            }

            const [notes] = await db.query(`
                SELECT rn.*, e.employee_fullname as employee_name, e.employee_mobile_number as employee_phone,
                       e.employee_mobile_number as employee_tel,
                       dn.dn_number as dispatch_note_number, dn.dn_date as dispatch_note_date,
                       w.warehouse_name, w.warehouse_code, w.description as warehouse_location
                FROM return_notes rn
                LEFT JOIN employees e ON rn.employee_id = e.id
                LEFT JOIN dispatch_notes dn ON rn.dispatch_note_id = dn.id
                LEFT JOIN warehouses w ON rn.warehouse_id = w.id
                WHERE rn.id = ? AND rn.deleted_at IS NULL ${agentFilter}
            `, params);
            
            if (notes.length === 0) {
                return res.status(404).json({ message: "Return Note not found" });
            }
            const note = notes[0];
            
            // Map employee name to customer_name for PDF compatibility
            note.customer_name = note.employee_name || note.warehouse_name;
            note.customer_address = note.warehouse_location;
            note.customer_tel = note.employee_tel || note.employee_phone;

            const [items] = await db.query(`
                SELECT rni.*, s.description as item_name, s.stock_number,
                       (SELECT quantity FROM dispatch_note_items WHERE dispatch_note_id = ? AND item_id = rni.item_id LIMIT 1) as dispatched_qty
                FROM return_note_items rni
                LEFT JOIN stock_items s ON rni.item_id = s.id
                WHERE rni.return_note_id = ? AND rni.deleted_at IS NULL
            `, [note.dispatch_note_id, id]);
            
            res.json({ ...note, items });
        } catch (err) {
            console.error("GET RETURN NOTE BY ID ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = ReturnNoteController;
