const { makeBaseController } = require("../../master/_shared/base.controller");
const CreditNotesModel = require("./credit_notes.model");

const db = require("../../../config/db");

const baseController = makeBaseController(CreditNotesModel);

const CreditNotesController = {
    ...baseController,

    list: async (req, res) => {
        try {
            const [rows] = await db.query("SELECT * FROM credit_notes WHERE deleted_at IS NULL ORDER BY id DESC");
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET CREDIT NOTES LIST ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getReferenceDocs: async (req, res) => {
        try {
            const { invoice_id } = req.query;
            if (!invoice_id) {
                return res.status(400).json({ ok: false, message: "invoice_id parameter is required" });
            }

            // Fetch Material Returns (MRS)
            const [mrs] = await db.query(
                "SELECT id, return_number AS doc_number, 'Material Return' AS doc_type, return_date AS doc_date FROM material_returns WHERE invoice_id = ? AND deleted_at IS NULL",
                [invoice_id]
            );

            // Fetch Delivery Orders (DO)
            const [dos] = await db.query(
                "SELECT id, do_number AS doc_number, 'Delivery Order' AS doc_type, do_date AS doc_date FROM delivery_orders WHERE invoice_id = ? AND deleted_at IS NULL",
                [invoice_id]
            );

            // Fetch Balance Orders (BO)
            const [bos] = await db.query(
                "SELECT id, bo_number AS doc_number, 'Balance Order' AS doc_type, bo_date AS doc_date FROM balance_orders WHERE invoice_id = ? AND deleted_at IS NULL",
                [invoice_id]
            );

            const allDocs = [...mrs, ...dos, ...bos];
            res.json({ ok: true, data: allDocs });
        } catch (err) {
            console.error("GET REFERENCE DOCS ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getReferenceItems: async (req, res) => {
        try {
            const { type, id } = req.query;
            if (!type || !id) {
                return res.status(400).json({ ok: false, message: "Both type and id query parameters are required" });
            }

            let items = [];
            if (type === 'Material Return') {
                const [rows] = await db.query(`
                    SELECT mri.item_id, s.description AS item_name, mri.quantity, mri.uom, COALESCE(ii.price, 0) AS price
                    FROM material_return_items mri
                    JOIN stock_items s ON mri.item_id = s.id
                    JOIN material_returns mr ON mri.return_id = mr.id
                    LEFT JOIN invoice_items ii ON mr.invoice_id = ii.invoice_id AND mri.item_id = ii.item_id
                    WHERE mri.return_id = ?
                `, [id]);
                items = rows;
            } else if (type === 'Delivery Order') {
                const [rows] = await db.query(`
                    SELECT doi.item_id, s.description AS item_name, doi.quantity, doi.uom, COALESCE(ii.price, 0) AS price
                    FROM delivery_order_items_detail doi
                    JOIN stock_items s ON doi.item_id = s.id
                    JOIN delivery_orders d ON doi.delivery_order_id = d.id
                    LEFT JOIN invoice_items ii ON d.invoice_id = ii.invoice_id AND doi.item_id = ii.item_id
                    WHERE doi.delivery_order_id = ?
                `, [id]);
                items = rows;
            } else if (type === 'Balance Order') {
                const [rows] = await db.query(`
                    SELECT boi.item_id, s.description AS item_name, boi.quantity, boi.uom, COALESCE(ii.price, 0) AS price
                    FROM balance_order_items boi
                    JOIN stock_items s ON boi.item_id = s.id
                    JOIN balance_orders bo ON boi.balance_order_id = bo.id
                    LEFT JOIN invoice_items ii ON bo.invoice_id = ii.invoice_id AND boi.item_id = ii.item_id
                    WHERE boi.balance_order_id = ?
                `, [id]);
                items = rows;
            } else {
                return res.status(400).json({ ok: false, message: "Invalid reference type: " + type });
            }

            res.json({ ok: true, data: items });
        } catch (err) {
            console.error("GET REFERENCE ITEMS ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const data = req.body;

            // Senior Architect Rule: Mandatory Invoice Linkage
            if (!data.linked_invoice_id && !data.invoice_no) {
                connection.release();
                return res.status(400).json({
                    ok: false,
                    message: "Credit Note must be linked to an originating Invoice."
                });
            }

            // Find customer details if only id is present
            if (data.customer_id && !data.customer_code) {
                const [cust] = await connection.query("SELECT customer_code FROM customers WHERE id = ?", [data.customer_id]);
                if (cust.length > 0) {
                    data.customer_code = cust[0].customer_code;
                }
            }

            // Find invoice details if only id is present
            if (data.linked_invoice_id && !data.invoice_no) {
                const [inv] = await connection.query("SELECT invoice_number FROM invoice WHERE id = ?", [data.linked_invoice_id]);
                if (inv.length > 0) {
                    data.invoice_no = inv[0].invoice_number;
                }
            }

            // Insert Credit Note
            // Filter insertPayload to only contain columns defined in the credit_notes database schema
            const allowedCols = [
                'credit_note_no', 'credit_note_date', 'invoice_no', 'customer_code',
                'hand_chit_date', 'less_invoice_no', 'reference_no', 'reference_type',
                'grand_total', 'created_by', 'linked_invoice_id', 'credit_note_type',
                'return_id', 'is_active'
            ];
            const insertPayload = {};
            for (const col of allowedCols) {
                if (data[col] !== undefined) {
                    insertPayload[col] = data[col];
                }
            }

            const result = await CreditNotesModel.create(insertPayload, { connection });
            const cnId = result.insertId || result.id;
            const creditNoteNo = result.credit_note_no || data.credit_note_no;

            // Insert Credit Note Items
            if (data.items && Array.isArray(data.items)) {
                for (const item of data.items) {
                    await connection.query(
                        "INSERT INTO credit_note_items (credit_note_id, item_id, item_name, quantity, uom, price) VALUES (?, ?, ?, ?, ?, ?)",
                        [
                            cnId,
                            item.item_id,
                            item.item_name || null,
                            item.quantity,
                            item.uom || null,
                            item.price
                        ]
                    );
                }
            }




            // Handle "Less Invoice" deduction
            if (data.less_invoice_no) {
                // Find target invoice details
                const [targetInv] = await connection.query(
                    "SELECT id, customer_id, grand_total FROM invoice WHERE invoice_number = ?",
                    [data.less_invoice_no]
                );

                if (targetInv.length > 0) {
                    const targetInvoiceId = targetInv[0].id;
                    const customerId = targetInv[0].customer_id;

                    // Generate next deposit code
                    const [rows] = await connection.query(
                        `SELECT deposit_code FROM payment_deposits ORDER BY id DESC LIMIT 1`
                    );
                    let next = 1;
                    if (rows.length > 0 && rows[0].deposit_code) {
                        const match = String(rows[0].deposit_code).match(/\d+$/);
                        if (match) next = parseInt(match[0], 10) + 1;
                    }
                    const depositCode = `DEP-${String(next).padStart(5, '0')}`;

                    // Insert payment deposit record
                    const [depResult] = await connection.query(
                        `INSERT INTO payment_deposits
                            (deposit_code, customer_id, received_date, payment_mode, cheque_no, total_amount, notes, created_by)
                         VALUES (?, ?, ?, 'Credit Note', ?, ?, ?, ?)`,
                        [
                            depositCode,
                            customerId,
                            data.credit_note_date || new Date().toISOString().slice(0, 10),
                            creditNoteNo,
                            data.grand_total || 0,
                            `Applied Credit Note ${creditNoteNo} to Invoice ${data.less_invoice_no}`,
                            req.user?.id || null
                        ]
                    );

                    const depositId = depResult.insertId;

                    // Insert payment line record
                    await connection.query(
                        `INSERT INTO payment_lines (deposit_id, invoice_id, allocated_amount, created_by)
                         VALUES (?, ?, ?, ?)`,
                        [depositId, targetInvoiceId, data.grand_total || 0, req.user?.id || null]
                    );
                }
            }

            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Credit Note generated successfully",
                id: cnId,
                credit_note_no: creditNoteNo
            });
        } catch (err) {
            await connection.rollback();
            console.error("CREATE CREDIT NOTE ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const [rows] = await db.query(`
                SELECT cn.*, c.customer_name, c.tin_number as customer_tin, c.customer_svat_number as customer_svat,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 

                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       i.invoice_number as linked_invoice_number,
                       i.invoice_date as linked_invoice_date,
                       i.created_at as time,
                       u.name as creator_name

                FROM credit_notes cn
                LEFT JOIN invoice i ON cn.linked_invoice_id = i.id
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN users u ON cn.created_by = u.id
                WHERE cn.id = ?
            `, [id]);
            
            if (rows.length === 0) {
                return res.status(404).json({ message: "Credit Note not found" });
            }

            const cn = rows[0];
            
            // Query Items directly from credit_note_items table
            const [items] = await db.query(`
                SELECT cni.item_id, cni.item_name, cni.quantity, cni.uom, cni.price
                FROM credit_note_items cni
                WHERE cni.credit_note_id = ?
            `, [id]);


            cn.items = items.map(item => {
                const sales_value = Number(item.quantity) * Number(item.price);
                const vat = sales_value * 0.18;
                return {
                    ...item,
                    sales_value,
                    vat,
                    total: sales_value + vat
                };
            });

            res.json(cn);
        } catch (err) {
            console.error("GET CREDIT NOTE BY ID ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    }

};

module.exports = CreditNotesController;

