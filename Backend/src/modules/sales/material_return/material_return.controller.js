const { makeBaseController } = require("../../master/_shared/base.controller");
const MaterialReturnModel = require("./material_return.model");
const MaterialReturnItemsModel = require("./material_return_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(MaterialReturnModel);

const MaterialReturnController = {
    ...baseController,

    list: async (req, res) => {
        try {
            const [rows] = await db.query("SELECT * FROM material_returns WHERE deleted_at IS NULL ORDER BY id DESC");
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

            // 1. Create Return Header
            const result = await MaterialReturnModel.create(returnData);
            const returnId = result.insertId || result.id;

            if (!returnId) throw new Error("Failed to create material return header");

            // 2. Process Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    // a) Create Detail
                    await MaterialReturnItemsModel.create({
                        ...item,
                        return_id: returnId
                    });

                    // b) Update Invoice tracking (returned_qty)
                    if (returnData.invoice_id) {
                        await connection.query(
                            "UPDATE invoice_items SET returned_qty = returned_qty + ? WHERE invoice_id = ? AND item_id = ?",
                            [item.quantity, returnData.invoice_id, item.item_id]
                        );
                    }

                    // c) Record Stock Movement (Stock In)
                    await connection.query(
                        "INSERT INTO stock_ledger (item_id, warehouse_id, transaction_type, quantity, reference_doc_type, reference_doc_id, created_by) VALUES (?, ?, 'RETURN', ?, 'Return', ?, ?)",
                        [item.item_id, returnData.warehouse_id || null, item.quantity, returnId, req.user?.id || null]
                    );
                }
            }

            // 3. Automatically Create Credit Note (Reverse Logistics)
            // Note: Total amount calculation might be needed if not provided in returnData
            const creditNoteData = {
                customer_id: returnData.customer_id,
                linked_invoice_id: returnData.invoice_id || null,
                return_id: returnId,
                amount: returnData.total_amount || 0, // Assuming frontend sends this
                reason: returnData.remarks || "Material Return",
                status: 'Open',
                created_by: req.user?.id || null,
                credit_note_date: new Date().toISOString().slice(0, 10)
            };

            const [cnResult] = await connection.query(
                "INSERT INTO credit_notes (customer_id, linked_invoice_id, return_id, credit_note_no, amount, reason, status, created_by, credit_note_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [
                    creditNoteData.customer_id,
                    creditNoteData.linked_invoice_id,
                    creditNoteData.return_id,
                    `CN-RET-${returnId}-${Date.now().toString().slice(-4)}`,
                    creditNoteData.amount,
                    creditNoteData.reason,
                    creditNoteData.status,
                    creditNoteData.created_by,
                    creditNoteData.credit_note_date
                ]
            );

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
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const [returns] = await db.query(`
                SELECT r.*, c.customer_name, c.tin_number as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel
                FROM material_returns r
                LEFT JOIN invoice i ON r.invoice_id = i.id
                LEFT JOIN customers c ON i.customer_id = c.id
                WHERE r.id = ?
            `, [id]);
            
            if (returns.length === 0) {
                return res.status(404).json({ message: "Material Return not found" });
            }
            const ret = returns[0];
            const [items] = await db.query(`
                SELECT m.*, s.description as item_name 
                FROM material_return_items m
                LEFT JOIN stock_items s ON m.item_id = s.id
                WHERE m.return_id = ?
            `, [id]);
            res.json({ ...ret, items });
        } catch (err) {
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = MaterialReturnController;
