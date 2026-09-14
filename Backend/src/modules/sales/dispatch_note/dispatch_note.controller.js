const { makeBaseController } = require("../../master/_shared/base.controller");
const DispatchNoteModel = require("./dispatch_note.model");
const DispatchNoteItemsModel = require("./dispatch_note_items.model");
const stockTransactionService = require("../../inventory/stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

const baseController = makeBaseController(DispatchNoteModel);

const DispatchNoteController = {
    ...baseController,

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...dnData } = req.body;

            // 1. Create DN Header
            const result = await DispatchNoteModel.create(dnData);
            const dnId = result.insertId || result.id;
            if (!dnId) throw new Error("Failed to create dispatch note header");

            // 2. Process Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    // a) Create Detail
                    await DispatchNoteItemsModel.create({
                        ...item,
                        dispatch_note_id: dnId
                    });

                    // b) Record Stock Movement (Stock Out - Internal Dispatch) & Update Stock Balances
                    await connection.query(
                        "INSERT INTO stock_ledger (item_id, warehouse_id, transaction_type, quantity, reference_doc_type, reference_doc_id, created_by) VALUES (?, ?, 'OUT', ?, 'DN', ?, ?)",
                        [item.item_id, dnData.warehouse_id || null, item.quantity, dnId, req.user?.id || null]
                    );

                    if (dnData.warehouse_id) {
                        await stockTransactionService.createTransaction({
                            txn_type: 'DN',
                            item_id: item.item_id,
                            from_warehouse_id: dnData.warehouse_id,
                            quantity: item.quantity,
                            reference_doc_type: 'DN',
                            reference_doc_id: dnId,
                            created_by: req.user?.id || null
                        }, { connection });
                    }
                }
            }

            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Dispatch Note created and stock issued successfully",
                id: dnId,
                dn_number: result.dn_number || dnData.dn_number
            });

        } catch (err) {
            await connection.rollback();
            console.error("CREATE DISPATCH NOTE ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    list: async (req, res) => {
        try {
            const [rows] = await db.query(`
                SELECT dn.*, w.warehouse_name, e.employee_fullname as employee_name
                FROM dispatch_notes dn
                LEFT JOIN warehouses w ON dn.warehouse_id = w.id
                LEFT JOIN employees e ON dn.employee_id = e.id
                WHERE dn.deleted_at IS NULL
                ORDER BY dn.id DESC
            `);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("LIST DISPATCH NOTES ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const [notes] = await db.query(`
                SELECT dn.*, w.warehouse_name, w.description as warehouse_location, w.warehouse_code,
                       e.employee_fullname as employee_name, e.employee_mobile_number as employee_phone
                FROM dispatch_notes dn
                LEFT JOIN warehouses w ON dn.warehouse_id = w.id
                LEFT JOIN employees e ON dn.employee_id = e.id
                WHERE dn.id = ?
            `, [id]);
            
            if (notes.length === 0) {
                return res.status(404).json({ message: "Dispatch Note not found" });
            }
            const note = notes[0];
            
            // Map employee info to customer fields for PDF uniformity
            note.customer_name = note.employee_name || note.warehouse_name;
            note.customer_address = note.warehouse_location;
            note.customer_tel = note.employee_phone;

            const [items] = await db.query(`
                SELECT d.*, s.description as item_name, s.stock_number, 
                       (d.quantity - COALESCE(d.invoiced_qty, 0) - COALESCE(d.returned_qty, 0)) as pending_qty
                FROM dispatch_note_items d
                LEFT JOIN stock_items s ON d.item_id = s.id
                WHERE d.dispatch_note_id = ?
            `, [id]);

            res.json({ ...note, items });
        } catch (err) {
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = DispatchNoteController;
