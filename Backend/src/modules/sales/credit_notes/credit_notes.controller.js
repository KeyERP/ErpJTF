const { makeBaseController } = require("../../master/_shared/base.controller");
const CreditNotesModel = require("./credit_notes.model");

const db = require("../../../config/db");

const baseController = makeBaseController(CreditNotesModel);

const CreditNotesController = {
    ...baseController,

    list: async (req, res) => {
        try {
            let agentFilter = "";
            const params = [];
            if (req.user?.role === 'agent' || req.query.agent_id) {
                const targetUserId = req.user?.role === 'agent' ? req.user.id : (req.query.user_id || req.query.agent_id);
                const targetAgentId = req.user?.agent_id || req.query.agent_id;
                agentFilter = ` AND (
                    cn.created_by = ? 
                    OR i.created_by = ? 
                    OR cn.created_by = (SELECT user_id FROM agents WHERE id = ? OR user_id = ? LIMIT 1) 
                    OR i.created_by = (SELECT user_id FROM agents WHERE id = ? OR user_id = ? LIMIT 1)
                    OR (i.salesman_code IS NOT NULL AND i.salesman_code COLLATE utf8mb4_unicode_ci = (SELECT agent_code COLLATE utf8mb4_unicode_ci FROM agents WHERE id = ? OR user_id = ? LIMIT 1))
                )`;
                params.push(targetUserId, targetUserId, targetAgentId, targetUserId, targetAgentId, targetUserId, targetAgentId, targetUserId);
            } else if (req.query.created_by) {
                agentFilter = " AND (cn.created_by = ? OR i.created_by = ?)";
                params.push(req.query.created_by, req.query.created_by);
            }

            const [rows] = await db.query(`
                SELECT cn.*, i.invoice_number 
                FROM credit_notes cn
                LEFT JOIN invoice i ON (cn.linked_invoice_id = i.id OR cn.invoice_no = i.invoice_number)
                WHERE cn.deleted_at IS NULL ${agentFilter} 
                ORDER BY cn.id DESC
            `, params);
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

            if (!data.created_by) {
                data.created_by = req.user?.id || null;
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

            const sub_total = cn.items.reduce((acc, item) => acc + item.sales_value, 0);
            const vat_amount = cn.items.reduce((acc, item) => acc + item.vat, 0);
            cn.sub_total = sub_total;
            cn.vat_amount = vat_amount;
            if (!cn.grand_total || Number(cn.grand_total) === 0) {
                cn.grand_total = sub_total + vat_amount;
            }

            res.json(cn);
        } catch (err) {
            console.error("GET CREDIT NOTE BY ID ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    sendEmailTrigger: async (req, res) => {
        try {
            const { id } = req.params;
            const { pdfBase64 } = req.body;

            const [rows] = await db.query(`
                SELECT cn.*, c.customer_name, 
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       i.invoice_number as linked_invoice_number
                FROM credit_notes cn
                LEFT JOIN invoice i ON cn.linked_invoice_id = i.id
                LEFT JOIN customers c ON i.customer_id = c.id
                WHERE cn.id = ?
                LIMIT 1
            `, [id]);

            if (rows.length === 0) {
                return res.status(404).json({ ok: false, message: "Credit Note not found" });
            }
            const cn = rows[0];

            if (!cn.customer_email) {
                return res.status(400).json({ ok: false, message: "No email address found for the customer" });
            }

            const [items] = await db.query(`
                SELECT cni.item_id, cni.item_name, cni.quantity, cni.uom, cni.price
                FROM credit_note_items cni
                WHERE cni.credit_note_id = ?
            `, [id]);

            const attachments = [];
            if (pdfBase64) {
                const base64Data = pdfBase64.split(',').pop();
                attachments.push({
                    filename: `CreditNote_${cn.credit_note_no || id}.pdf`,
                    content: Buffer.from(base64Data, 'base64'),
                    contentType: 'application/pdf'
                });
            }

            const calculatedTotal = Number(cn.grand_total || 0) > 0 
                ? Number(cn.grand_total) 
                : items.reduce((sum, it) => sum + ((Number(it.quantity) || 0) * (Number(it.price) || 0) * 1.18), 0);

            const htmlContent = `
                <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; background-color: #ffffff;">
                    <div style="text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 20px;">
                        <h2 style="margin: 0; color: #1e293b; font-size: 22px;">VIS ERP SYSTEM</h2>
                        <p style="margin: 4px 0 0 0; color: #2563eb; font-weight: bold; font-size: 14px;">CREDIT NOTE #${cn.credit_note_no || id}</p>
                    </div>

                    <div style="margin-bottom: 20px;">
                        <p style="font-size: 14px; color: #334155; margin: 0;"><strong>Customer:</strong> ${cn.customer_name || 'Valued Customer'}</p>
                        ${cn.customer_address ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">${cn.customer_address}</p>` : ''}
                        ${cn.customer_tel ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">Tel: ${cn.customer_tel}</p>` : ''}
                        ${cn.linked_invoice_number ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #2563eb;">Ref Invoice #: <strong>${cn.linked_invoice_number}</strong></p>` : ''}
                        ${cn.reference_no ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">Ref Document #: <strong>${cn.reference_no}</strong></p>` : ''}
                    </div>

                    <p style="font-size: 14px; color: #334155;">Dear ${cn.customer_name || 'Customer'},</p>
                    <p style="font-size: 14px; color: #334155; line-height: 1.5;">Please find attached the official Credit Note document for your reference.</p>

                    ${items && items.length > 0 ? `
                    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                        <thead>
                            <tr style="background-color: #1e293b; color: #ffffff; text-align: left; font-size: 12px;">
                                <th style="padding: 10px;">Item</th>
                                <th style="padding: 10px; text-align: right;">Qty</th>
                                <th style="padding: 10px; text-align: right;">Unit Rate</th>
                                <th style="padding: 10px; text-align: right;">Total (incl. VAT)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${items.map(item => {
                                const lineSalesVal = (Number(item.quantity) || 0) * (Number(item.price) || 0);
                                const lineTotal = lineSalesVal * 1.18;
                                return `
                                <tr style="border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #334155;">
                                    <td style="padding: 10px; font-weight: 500;">${item.item_name || item.item_id}</td>
                                    <td style="padding: 10px; text-align: right; font-weight: bold; color: #2563eb;">${Math.round(Number(item.quantity || 0))} ${item.uom || ''}</td>
                                    <td style="padding: 10px; text-align: right;">${Number(item.price || 0).toFixed(2)}</td>
                                    <td style="padding: 10px; text-align: right; font-weight: bold;">LKR ${lineTotal.toFixed(2)}</td>
                                </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                    ` : ''}

                    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-top: 16px; text-align: right;">
                        <p style="margin: 0; font-size: 15px; font-weight: bold; color: #1e293b;">Total Credit: <span style="color: #2563eb;">LKR ${calculatedTotal.toFixed(2)}</span></p>
                    </div>

                    <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; text-align: center;">
                        <p style="margin: 0; font-size: 12px; color: #94a3b8;">Thank you for your business!</p>
                        <p style="margin: 4px 0 0 0; font-size: 11px; color: #cbd5e1;">VIS ERP System &bull; Intelligent Enterprise Solutions</p>
                    </div>
                </div>
            `;

            const MailService = require("../../../utils/mail.service");
            const emailResult = await MailService.sendEmail({
                to: cn.customer_email,
                subject: `Credit Note #${cn.credit_note_no || id} - VIS ERP SYSTEM`,
                html: htmlContent,
                attachments: attachments
            });

            const isSuccess = typeof emailResult === 'boolean' ? emailResult : (emailResult && emailResult.success);

            if (isSuccess) {
                res.json({ ok: true, success: true, message: `Credit Note email sent to ${cn.customer_email}` });
            } else {
                const errMsg = (typeof emailResult === 'object' && emailResult?.error) 
                    ? emailResult.error 
                    : `Failed to send email to ${cn.customer_email}`;
                res.status(400).json({ ok: false, message: errMsg });
            }
        } catch (err) {
            console.error("SEND CREDIT NOTE EMAIL ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Failed to send Credit Note email"
            });
        }
    }

};

module.exports = CreditNotesController;

