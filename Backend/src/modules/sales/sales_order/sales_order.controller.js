const { makeBaseController } = require("../../master/_shared/base.controller");
const SalesOrderModel = require("./sales_order.model");
const SalesOrderItemsModel = require("./sales_order_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(SalesOrderModel);

const SalesOrderController = {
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
                        s.created_by = ? 
                        OR i.created_by = ? 
                        OR s.created_by = (SELECT user_id FROM agents WHERE id = ?)
                        OR i.created_by = (SELECT user_id FROM agents WHERE id = ?)
                        OR (i.salesman_code IS NOT NULL AND i.salesman_code COLLATE utf8mb4_unicode_ci = (SELECT agent_code COLLATE utf8mb4_unicode_ci FROM agents WHERE id = ? OR user_id = ? LIMIT 1))
                        OR (i.salesman_code IS NOT NULL AND i.salesman_code COLLATE utf8mb4_unicode_ci = CONCAT('SM-', ?) COLLATE utf8mb4_unicode_ci)
                    )
                `;
                params.push(targetUserId, targetUserId, targetAgentId, targetAgentId, targetAgentId, targetUserId, targetUserId);
            } else if (req.query.created_by) {
                agentFilter = " AND (s.created_by = ? OR i.created_by = ?)";
                params.push(req.query.created_by, req.query.created_by);
            }

            const [rows] = await db.query(`
                SELECT s.*, c.customer_name, i.invoice_number, u.name as creator_name
                FROM sales_orders s
                LEFT JOIN invoice i ON s.invoice_id = i.id
                LEFT JOIN customers c ON s.customer_id = c.id
                LEFT JOIN users u ON s.created_by = u.id
                WHERE s.deleted_at IS NULL ${agentFilter}
                ORDER BY s.id DESC
            `, params);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET SALES ORDERS LIST ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            let agentFilter = "";
            const params = [id];
            if (req.user?.role === 'agent') {
                agentFilter = " AND (s.created_by = ? OR i.created_by = ?)";
                params.push(req.user.id, req.user.id);
            }

            const [orders] = await db.query(`
                SELECT s.*, c.customer_name, c.tin_number as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       i.invoice_number as invoice_number, i.invoice_date as invoice_date,
                       u.name as creator_name
                FROM sales_orders s
                LEFT JOIN invoice i ON s.invoice_id = i.id
                LEFT JOIN customers c ON s.customer_id = c.id
                LEFT JOIN users u ON s.created_by = u.id
                WHERE s.id = ? AND s.deleted_at IS NULL ${agentFilter}
            `, params);
            
            if (orders.length === 0) {
                return res.status(404).json({ message: "Sales Order not found" });
            }
            const order = orders[0];

            // Fetch items
            const [items] = await db.query(`
                SELECT si.*, st.stock_number, w.warehouse_name as wh_name, w.warehouse_code as wh_code
                FROM sales_order_items si
                LEFT JOIN stock_items st ON si.item_id = st.id
                LEFT JOIN warehouses w ON si.warehouse_id = w.id
                WHERE si.sales_order_id = ?
            `, [id]);

            order.items = items.map(item => ({
                ...item,
                warehouse_name: item.warehouse_name || item.wh_name || null,
                warehouse_code: item.location_code || item.wh_code || null,
                location_code: item.location_code || item.wh_code || null
            }));

            const firstWhItem = order.items.find(i => i.warehouse_name || i.warehouse_code);
            if (firstWhItem) {
                order.warehouse_name = firstWhItem.warehouse_name;
                order.warehouse_code = firstWhItem.warehouse_code;
            }

            res.json({ ok: true, data: order });

        } catch (err) {
            console.error("GET SALES ORDER BY ID ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
                code: err?.code,
            });
        }
    },

    create: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            const { items, ...soData } = req.body;

            if (!soData.invoice_id) {
                throw new Error("Reference invoice is required");
            }
            if (!soData.customer_id) {
                throw new Error("Customer is required");
            }

            // Create Sales Order Header
            const created = await SalesOrderModel.create({
                ...soData,
                created_by: req.user?.id || null,
                sales_order_number: 'AUTO-GENERATED'
            }, { connection });

            const soId = created.insertId || created.id;
            if (!soId) throw new Error("Failed to create sales order header");

            // Process Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    if (!item.item_id) continue;
                    await connection.query(
                        "INSERT INTO sales_order_items (sales_order_id, item_id, item_name, quantity, uom, created_by) VALUES (?, ?, ?, ?, ?, ?)",
                        [soId, item.item_id, item.item_name, item.quantity, item.uom, req.user?.id || null]
                    );
                }
            }

            await connection.commit();

            const finalOrder = await SalesOrderModel.findById(soId);

            res.status(201).json({
                ok: true,
                message: "Sales Order created successfully",
                data: finalOrder
            });

        } catch (err) {
            await connection.rollback();
            console.error("CREATE SALES ORDER ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
            });
        } finally {
            connection.release();
        }
    },

    sendEmailTrigger: async (req, res) => {
        try {
            const { id } = req.params;
            const { pdfBase64 } = req.body;
            const MailService = require("../../../utils/mail.service");

            console.log(`Triggering email for Sales Order ID: ${id}`);

            // Fetch Sales Order with Customer and Item info
            const [orders] = await db.query(`
                SELECT s.*, c.customer_name, c.tin_number as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       i.invoice_number as invoice_number,
                       u.name as creator_name
                FROM sales_orders s
                LEFT JOIN invoice i ON s.invoice_id = i.id
                LEFT JOIN customers c ON s.customer_id = c.id
                LEFT JOIN users u ON s.created_by = u.id
                WHERE s.id = ? AND s.deleted_at IS NULL
            `, [id]);

            if (orders.length === 0) {
                return res.status(404).json({ ok: false, message: "Sales Order not found" });
            }
            const order = orders[0];

            if (!order.customer_email) {
                return res.status(400).json({ ok: false, message: "Customer email address not found for this Sales Order" });
            }

            // Fetch items
            const [items] = await db.query(`
                SELECT si.*, st.stock_number
                FROM sales_order_items si
                LEFT JOIN stock_items st ON si.item_id = st.id
                WHERE si.sales_order_id = ?
            `, [id]);
            order.items = items;

            // Prepare attachments if PDF provided
            const attachments = [];
            if (pdfBase64) {
                const base64Data = pdfBase64.split(',').pop();
                attachments.push({
                    filename: `SalesOrder_${order.sales_order_number || id}.pdf`,
                    content: Buffer.from(base64Data, 'base64'),
                    contentType: 'application/pdf'
                });
            }

            // Prepare HTML email template
            const htmlContent = `
                <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; background-color: #ffffff;">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 20px;">
                        <div>
                            <h2 style="margin: 0; color: #1e3a8a; font-size: 22px;">VIS ERP SYSTEM</h2>
                            <p style="margin: 4px 0 0 0; color: #64748b; font-size: 13px;">Main Street, Colombo, Sri Lanka | Tel: +94 11 234 5678</p>
                        </div>
                        <div style="text-align: right;">
                            <h2 style="margin: 0; color: #2563eb; font-size: 20px;">SALES ORDER</h2>
                            <p style="margin: 4px 0 0 0; font-size: 14px; font-weight: bold; color: #334155;"># ${order.sales_order_number || id}</p>
                            <p style="margin: 2px 0 0 0; font-size: 12px; color: #64748b;">Date: ${order.so_date ? new Date(order.so_date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB')}</p>
                        </div>
                    </div>

                    <div style="margin-bottom: 20px; background-color: #f8fafc; padding: 12px 16px; border-radius: 6px;">
                        <p style="margin: 0 0 4px 0; font-size: 12px; font-weight: bold; color: #64748b; text-transform: uppercase;">Customer Details</p>
                        <p style="margin: 0; font-size: 15px; font-weight: bold; color: #1e293b;">${order.customer_name || 'Valued Customer'}</p>
                        ${order.customer_address ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">${order.customer_address}</p>` : ''}
                        ${order.customer_tel ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #475569;">Tel: ${order.customer_tel}</p>` : ''}
                        ${order.invoice_number ? `<p style="margin: 4px 0 0 0; font-size: 13px; color: #2563eb;">Ref Invoice #: <strong>${order.invoice_number}</strong></p>` : ''}
                    </div>

                    <p style="font-size: 14px; color: #334155;">Dear ${order.customer_name || 'Customer'},</p>
                    <p style="font-size: 14px; color: #334155; line-height: 1.5;">Please find attached the official Sales Order document for your reference.</p>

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
                                    <td style="padding: 10px; text-align: right; font-weight: bold; color: #2563eb;">${item.quantity}</td>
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

            const emailResult = await MailService.sendEmail({
                to: order.customer_email,
                subject: `Sales Order #${order.sales_order_number || id} - VIS ERP SYSTEM`,
                html: htmlContent,
                attachments: attachments
            });

            const isSuccess = typeof emailResult === 'boolean' ? emailResult : (emailResult && emailResult.success);

            if (isSuccess) {
                res.json({ ok: true, success: true, message: `Sales order email sent to ${order.customer_email}` });
            } else {
                const errMsg = (typeof emailResult === 'object' && emailResult?.error) 
                    ? emailResult.error 
                    : `Failed to send email to ${order.customer_email}`;
                res.status(400).json({ ok: false, message: errMsg });
            }
        } catch (err) {
            console.error("SEND SALES ORDER EMAIL ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Failed to send sales order email",
            });
        }
    },

    updateLogistics: async (req, res) => {
        try {
            const { id } = req.params;
            const { receiver_name, delivery_place, delivery_address, delivery_date, remarks } = req.body;

            await db.query(
                `UPDATE sales_orders 
                 SET receiver_name = ?, delivery_place = ?, delivery_address = ?, delivery_date = ?, remarks = ?, updated_by = ? 
                 WHERE id = ? AND deleted_at IS NULL`,
                [receiver_name || null, delivery_place || null, delivery_address || null, delivery_date || null, remarks || null, req.user?.id || null, id]
            );

            res.json({ ok: true, message: "Sales order logistics details updated successfully" });
        } catch (err) {
            console.error("UPDATE SALES ORDER LOGISTICS ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = SalesOrderController;

