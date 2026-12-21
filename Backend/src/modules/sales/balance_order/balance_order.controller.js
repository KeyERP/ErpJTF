const { makeBaseController } = require("../../master/_shared/base.controller");
const BalanceOrderModel = require("./balance_order.model");
const BalanceOrderItemsModel = require("./balance_order_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(BalanceOrderModel);

const BalanceOrderController = {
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

            const params = [];
            let agentFilter = "";
            if (isAgent) {
                const targetUserId = req.user?.id || 0;
                const targetAgentId = agentId || 0;
                agentFilter = `
                    AND (
                        b.created_by = ? 
                        OR i.created_by = ? 
                        OR d.created_by = ?
                        OR b.created_by = (SELECT user_id FROM agents WHERE id = ?)
                        OR i.created_by = (SELECT user_id FROM agents WHERE id = ?)
                        OR d.created_by = (SELECT user_id FROM agents WHERE id = ?)
                        OR d.warehouse_id IN (
                            SELECT aw.warehouse_id FROM agent_warehouses aw 
                            JOIN warehouses w ON aw.warehouse_id = w.id
                            WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                              AND LOWER(w.warehouse_code) != 'rtwh'
                              AND LOWER(w.warehouse_name) != 'retail warehouse'
                        )
                    )
                `;
                params.push(targetUserId, targetUserId, targetUserId, targetAgentId, targetAgentId, targetAgentId, targetAgentId, targetUserId);
            } else if (req.query.created_by) {
                agentFilter = " AND (b.created_by = ? OR i.created_by = ? OR d.created_by = ?)";
                params.push(req.query.created_by, req.query.created_by, req.query.created_by);
            }

            const [rows] = await db.query(`
                SELECT b.*, COALESCE(i.invoice_number, '') as invoice_number, COALESCE(d.do_number, '') as do_number, 
                       COALESCE(NULLIF(d.customer_name, ''), NULLIF(i.customer_name, ''), c.customer_name, cust_d.customer_name, '') as customer_name 
                FROM balance_orders b
                LEFT JOIN invoice i ON b.invoice_id = i.id
                LEFT JOIN delivery_orders d ON (b.delivery_order_id = d.id OR (b.delivery_order_id IS NULL AND (d.bo_number = b.bo_number OR (b.invoice_id IS NOT NULL AND i.id = d.invoice_id))))
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN customers cust_d ON d.customer_id = cust_d.id
                WHERE b.deleted_at IS NULL ${agentFilter}
                ORDER BY b.id DESC
            `, params);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET BALANCE ORDERS ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...boData } = req.body;
            boData.created_by = req.user?.id || null;

            // 1. Create BO Header
            if (!boData.bo_date) boData.bo_date = new Date().toISOString().slice(0, 10);

            const result = await BalanceOrderModel.create(boData);
            const boId = result.id || result.insertId;

            if (!boId) throw new Error("Failed to create balance order header");

            // 2. Create Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    await BalanceOrderItemsModel.create({
                        ...item,
                        balance_order_id: boId
                    });
                }
            }

            await connection.commit();
            res.status(201).json({
                success: true,
                message: "Balance Order created successfully",
                id: boId,
                bo_number: result.bo_number || boData.bo_number
            });

        } catch (err) {
            await connection.rollback();
            console.error("CREATE BALANCE ORDER ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            let agentFilter = "";
            const queryParams = [id];
            if (req.user?.role === 'agent') {
                agentFilter = " AND (b.created_by = ? OR i.created_by = ? OR d.created_by = ?)";
                queryParams.push(req.user.id, req.user.id, req.user.id);
            }

            const [orders] = await db.query(`
                SELECT b.*, i.invoice_number, COALESCE(d.do_number, '') as do_number, COALESCE(d.remarks, '') as remarks, 
                       COALESCE(NULLIF(d.customer_name, ''), NULLIF(i.customer_name, ''), c.customer_name, cust_d.customer_name, '') as customer_name, 
                       COALESCE(c.tin_number, cust_d.tin_number, '') as customer_tin,
                       CONCAT(COALESCE(c.customer_address_line1, cust_d.customer_address_line1, ''), ', ', IFNULL(COALESCE(c.customer_address_line2, cust_d.customer_address_line2), '')) as customer_address, 
                       COALESCE(c.customer_email, c.email, cust_d.customer_email, cust_d.email) as customer_email, 
                       COALESCE(c.customer_mobile_number, cust_d.customer_mobile_number) as customer_tel,
                       w.warehouse_code as warehouse_code,
                       w.warehouse_name as warehouse_name,
                       cn.credit_note_no as credit_note_no
                FROM balance_orders b
                LEFT JOIN invoice i ON b.invoice_id = i.id
                LEFT JOIN delivery_orders d ON (b.delivery_order_id = d.id OR (b.delivery_order_id IS NULL AND (d.bo_number = b.bo_number OR (b.invoice_id IS NOT NULL AND i.id = d.invoice_id))))
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN customers cust_d ON d.customer_id = cust_d.id
                LEFT JOIN warehouses w ON d.warehouse_id = w.id
                LEFT JOIN credit_notes cn ON i.id = cn.linked_invoice_id
                WHERE b.id = ? ${agentFilter}
                LIMIT 1
            `, queryParams);
            
            if (orders.length === 0) {
                return res.status(404).json({ message: "Balance Order not found" });
            }
            const order = orders[0];
            const [items] = await db.query(`
                SELECT b.*, MAX(s.description) as item_name, MAX(s.stock_number) as stock_number, MAX(ii.price) as price, (b.quantity * MAX(ii.price)) as total
                FROM balance_order_items b
                LEFT JOIN stock_items s ON b.item_id = s.id
                LEFT JOIN balance_orders bo ON b.balance_order_id = bo.id
                LEFT JOIN invoice_items ii ON bo.invoice_id = ii.invoice_id AND b.item_id = ii.item_id
                WHERE b.balance_order_id = ?
                GROUP BY b.id
            `, [id]);
            res.json({ ...order, items });
        } catch (err) {
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getPendingItems: async (req, res) => {
        try {
            const { id } = req.params;
            const [orders] = await db.query(`
                SELECT bo.*, inv.customer_id, 
                       COALESCE(NULLIF(d.customer_name, ''), NULLIF(inv.customer_name, ''), c.customer_name, cust_d.customer_name, '') as customer_name
                FROM balance_orders bo
                LEFT JOIN invoice inv ON bo.invoice_id = inv.id
                LEFT JOIN delivery_orders d ON bo.delivery_order_id = d.id
                LEFT JOIN customers c ON inv.customer_id = c.id
                LEFT JOIN customers cust_d ON d.customer_id = cust_d.id
                WHERE bo.id = ?
                LIMIT 1
            `, [id]);

            if (orders.length === 0) {
                return res.status(404).json({ message: "Balance Order not found" });
            }
            const order = orders[0];

            // Only fetch items that haven't been fully delivered
            const [items] = await db.query(`
                SELECT b.*, s.description as item_name, s.stock_number, (b.quantity - b.delivered_qty) as pending_qty
                FROM balance_order_items b
                LEFT JOIN stock_items s ON b.item_id = s.id
                WHERE b.balance_order_id = ? AND (b.quantity - b.delivered_qty) > 0
            `, [id]);

            res.json({ ...order, items });
        } catch (err) {
            console.error("GET PENDING BO ITEMS ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    sendEmailTrigger: async (req, res) => {
        try {
            const { id } = req.params;
            const { pdfBase64 } = req.body;

            const [orders] = await db.query(`
                SELECT b.*, i.invoice_number, COALESCE(d.do_number, '') as do_number,
                       COALESCE(c.customer_name, cust_d.customer_name, '') as customer_name,
                       CONCAT(COALESCE(c.customer_address_line1, cust_d.customer_address_line1, ''), ', ', IFNULL(COALESCE(c.customer_address_line2, cust_d.customer_address_line2), '')) as customer_address, 
                       COALESCE(c.customer_email, c.email, cust_d.customer_email, cust_d.email) as customer_email,
                       COALESCE(c.customer_mobile_number, cust_d.customer_mobile_number) as customer_tel
                FROM balance_orders b
                LEFT JOIN invoice i ON b.invoice_id = i.id
                LEFT JOIN delivery_orders d ON (b.delivery_order_id = d.id OR (b.delivery_order_id IS NULL AND b.invoice_id IS NOT NULL AND i.id = d.invoice_id))
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN customers cust_d ON d.customer_id = cust_d.id
                WHERE b.id = ?
                LIMIT 1
            `, [id]);

            if (orders.length === 0) {
                return res.status(404).json({ ok: false, message: "Balance Order not found" });
            }
            const order = orders[0];

            if (!order.customer_email) {
                return res.status(400).json({ ok: false, message: "No email address found for the customer" });
            }

            const [items] = await db.query(`
                SELECT b.*, s.description as item_name, s.stock_number
                FROM balance_order_items b
                LEFT JOIN stock_items s ON b.item_id = s.id
                WHERE b.balance_order_id = ?
            `, [id]);

            const attachments = [];
            if (pdfBase64) {
                const base64Data = pdfBase64.split(',').pop();
                attachments.push({
                    filename: `BalanceOrder_${order.bo_number || id}.pdf`,
                    content: Buffer.from(base64Data, 'base64'),
                    contentType: 'application/pdf'
                });
            }

            const htmlContent = `
                <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; background-color: #ffffff;">
                    <div style="text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 20px;">
                        <h2 style="margin: 0; color: #1e293b; font-size: 22px;">VIS ERP SYSTEM</h2>
                        <p style="margin: 4px 0 0 0; color: #2563eb; font-weight: bold; font-size: 14px;">BALANCE ORDER #${order.bo_number || id}</p>
                    </div>

                    <div style="margin-bottom: 20px;">
                        <p style="font-size: 14px; color: #334155; margin: 0;"><strong>Customer:</strong> ${order.customer_name || 'Valued Customer'}</p>
                        ${order.customer_address ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">${order.customer_address}</p>` : ''}
                        ${order.customer_tel ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">Tel: ${order.customer_tel}</p>` : ''}
                        ${order.invoice_number ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #2563eb;">Ref Invoice #: <strong>${order.invoice_number}</strong></p>` : ''}
                        ${order.do_number ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">Ref DO #: <strong>${order.do_number}</strong></p>` : ''}
                    </div>

                    <p style="font-size: 14px; color: #334155;">Dear ${order.customer_name || 'Customer'},</p>
                    <p style="font-size: 14px; color: #334155; line-height: 1.5;">Please find attached the official Balance Order document representing your pending balance items.</p>

                    ${items && items.length > 0 ? `
                    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                        <thead>
                            <tr style="background-color: #1e293b; color: #ffffff; text-align: left; font-size: 12px;">
                                <th style="padding: 10px;">Item Description</th>
                                <th style="padding: 10px;">Stock No</th>
                                <th style="padding: 10px; text-align: right;">Pending Qty</th>
                                <th style="padding: 10px;">Unit</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${items.map(item => `
                                <tr style="border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #334155;">
                                    <td style="padding: 10px; font-weight: 500;">${item.item_name || item.item_id}</td>
                                    <td style="padding: 10px; color: #64748b;">${item.stock_number || '-'}</td>
                                    <td style="padding: 10px; text-align: right; font-weight: bold; color: #2563eb;">${Math.round(Number(item.quantity || 0))}</td>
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
                subject: `Balance Order #${order.bo_number || id} - VIS ERP SYSTEM`,
                html: htmlContent,
                attachments: attachments
            });

            const isSuccess = typeof emailResult === 'boolean' ? emailResult : (emailResult && emailResult.success);

            if (isSuccess) {
                res.json({ ok: true, success: true, message: `Balance Order email sent to ${order.customer_email}` });
            } else {
                const errMsg = (typeof emailResult === 'object' && emailResult?.error) 
                    ? emailResult.error 
                    : `Failed to send email to ${order.customer_email}`;
                res.status(400).json({ ok: false, message: errMsg });
            }
        } catch (err) {
            console.error("SEND BALANCE ORDER EMAIL ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Failed to send Balance Order email"
            });
        }
    }
};

module.exports = BalanceOrderController;
