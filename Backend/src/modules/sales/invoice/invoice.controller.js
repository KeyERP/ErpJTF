const { makeBaseController } = require("../../master/_shared/base.controller");
const InvoiceModel = require("./invoice.model");
const InvoiceItemsModel = require("./invoice_items.model");
const InvoiceAppliedTaxesModel = require("./invoice_applied_taxes.model");
const CustomerModel = require("../../master/customer/customer.model");
const { getCustomerCreditSummary } = require("../../master/customer/customer.controller");
const MailService = require("../../../utils/mail.service");
const db = require("../../../config/db");
const companyConfig = require("../../../config/company.config");
const numberToWords = require("../../../utils/numberToWords");

const baseController = makeBaseController(InvoiceModel);

const InvoiceController = {
    ...baseController,

    // Override create to handle master-detail insertion and IRD Compliance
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
                        i.created_by = ? 
                        OR i.created_by = (SELECT user_id FROM agents WHERE id = ?)
                        OR (i.salesman_code IS NOT NULL AND i.salesman_code COLLATE utf8mb4_unicode_ci = (SELECT agent_code COLLATE utf8mb4_unicode_ci FROM agents WHERE id = ? OR user_id = ? LIMIT 1))
                        OR (i.salesman_code IS NOT NULL AND i.salesman_code COLLATE utf8mb4_unicode_ci = CONCAT('SM-', ?) COLLATE utf8mb4_unicode_ci)
                        OR i.id IN (
                            SELECT d.invoice_id FROM delivery_orders d 
                            WHERE d.invoice_id IS NOT NULL 
                              AND (
                                d.created_by = ? 
                                OR d.warehouse_id IN (
                                   SELECT aw.warehouse_id FROM agent_warehouses aw 
                                   JOIN warehouses w ON aw.warehouse_id = w.id
                                   WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                                     AND LOWER(w.warehouse_code) != 'rtwh'
                                     AND LOWER(w.warehouse_name) != 'retail warehouse'
                                )
                              )
                        )
                    )
                `;
                params.push(targetUserId, targetAgentId, targetAgentId, targetUserId, targetUserId, targetUserId, targetAgentId, targetUserId);
            } else if (req.query.created_by) {
                agentFilter = " AND i.created_by = ?";
                params.push(req.query.created_by);
            }

            const [rows] = await db.query(`
                SELECT i.*, 
                       COALESCE(NULLIF(i.customer_name, ''), c.customer_name) as customer_name, 
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') as created_by_name,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') as creator_name,
                       COALESCE(NULLIF(emp.employee_reg_no, ''), i.sales_code) as salesperson_emp_no,
                       COALESCE(NULLIF(emp.employee_fullname, ''), NULLIF(emp.employee_name_with_initial, ''), i.salesman_code) as salesperson_name,
                       COALESCE(pl.total_paid, 0) AS total_paid,
                       (COALESCE(i.grand_total, 0) - COALESCE(pl.total_paid, 0)) AS outstanding_amount,
                       COALESCE(it.total_qty, 0) AS total_qty,
                       COALESCE(it.delivered_qty, 0) AS delivered_qty,
                       COALESCE(it.returned_qty, 0) AS returned_qty,
                       COALESCE(bo.bo_count, 0) AS bo_count,
                       COALESCE(cn.cn_count, 0) AS cn_count,
                       COALESCE(sd.sd_count, 0) AS sd_count,
                       COALESCE(mr.mr_count, 0) AS mr_count
                FROM invoice i
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN users u ON i.created_by = u.id
                LEFT JOIN employees emp ON i.employee_id = emp.id
                LEFT JOIN (
                    SELECT invoice_id, SUM(allocated_amount) AS total_paid
                    FROM payment_lines
                    WHERE deleted_at IS NULL
                    GROUP BY invoice_id
                ) pl ON pl.invoice_id = i.id
                LEFT JOIN (
                    SELECT invoice_id, 
                           SUM(quantity) AS total_qty, 
                           SUM(delivered_qty) AS delivered_qty,
                           SUM(returned_qty) AS returned_qty
                    FROM invoice_items
                    WHERE deleted_at IS NULL
                    GROUP BY invoice_id
                ) it ON it.invoice_id = i.id
                LEFT JOIN (
                    SELECT invoice_id, COUNT(*) AS bo_count
                    FROM balance_orders
                    WHERE deleted_at IS NULL AND (status IS NULL OR status != 'Closed')
                    GROUP BY invoice_id
                ) bo ON bo.invoice_id = i.id
                LEFT JOIN (
                    SELECT linked_invoice_id, COUNT(*) AS cn_count
                    FROM credit_notes
                    WHERE deleted_at IS NULL
                    GROUP BY linked_invoice_id
                ) cn ON cn.linked_invoice_id = i.id
                LEFT JOIN (
                    SELECT invoice_id, COUNT(*) AS sd_count
                    FROM special_discounts
                    WHERE deleted_at IS NULL
                    GROUP BY invoice_id
                ) sd ON sd.invoice_id = i.id
                LEFT JOIN (
                    SELECT invoice_id, COUNT(*) AS mr_count
                    FROM material_returns
                    WHERE deleted_at IS NULL
                    GROUP BY invoice_id
                ) mr ON mr.invoice_id = i.id
                WHERE i.deleted_at IS NULL
                ${agentFilter}
                ORDER BY i.id DESC
            `, params);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET INVOICES ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    listMyInvoices: async (req, res) => {
        try {
            const customerId = req.user.customer_id;
            if (!customerId) return res.status(403).json({ ok: false, message: "Only customers can access this" });

            const rows = await InvoiceModel.findWhere({ customer_id: customerId });
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET MY INVOICES ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        try {
            console.log("---------------- INVOKING IRD COMPLIANT INVOICE CREATE ----------------");
            const NumberingService = require("../../../utils/numbering.service");

            const { items, ...bodyData } = req.body;

            // --- 0. DISCOUNT VALIDATION (Disallow negative discounts) ---
            if (
                (bodyData.discount_percentage !== undefined && parseFloat(bodyData.discount_percentage) < 0) ||
                (bodyData.discount_amount !== undefined && parseFloat(bodyData.discount_amount) < 0) ||
                (bodyData.discount !== undefined && parseFloat(bodyData.discount) < 0)
            ) {
                return res.status(400).json({ ok: false, message: "Discount value must be a positive value" });
            }

            if (items && Array.isArray(items)) {
                for (const item of items) {
                    if (
                        (item.discount_percentage !== undefined && parseFloat(item.discount_percentage) < 0) ||
                        (item.discount_amount !== undefined && parseFloat(item.discount_amount) < 0)
                    ) {
                        return res.status(400).json({ ok: false, message: "Item discount value must be a positive value" });
                    }
                }
            }

            // Extract IRD fields explicitly
            const invoiceData = {
                ...bodyData,
                invoice_type: bodyData.invoice_type || 'Non-Tax Invoice',
                payment_mode: bodyData.payment_mode,
                place_of_supply: bodyData.place_of_supply,
                date_of_delivery: bodyData.date_of_delivery,
                customer_id: parseInt(bodyData.customer_id) || null,
                customer_name: bodyData.customer_name ? String(bodyData.customer_name).trim() : null,
                amount_in_words: bodyData.amount_in_words,
                status: 1 // Always create as Draft first
            };

            // --- 1. PRE-VALIDATION & DEFAULTING ---
            if (!invoiceData.invoice_date) {
                invoiceData.invoice_date = new Date().toISOString().slice(0, 10);
            }
            if (!invoiceData.date_of_delivery) {
                invoiceData.date_of_delivery = invoiceData.invoice_date;
            }

            // Validate Mandatory Fields based on Type
            if (invoiceData.invoice_type === 'Tax Invoice') {
                if (!invoiceData.customer_id) throw new Error("Customer is mandatory for Tax Invoice");
                if (!invoiceData.place_of_supply) throw new Error("Place of Supply is mandatory for Tax Invoice");
                if (!invoiceData.payment_mode) throw new Error("Mode of Payment is mandatory for Tax Invoice");

                const customer = await CustomerModel.findById(invoiceData.customer_id);
                if (!customer) throw new Error("Invalid Customer ID");

                const custTin = (bodyData.purchaser_tin || customer.tin_number || customer.customer_vat_number || '').toString().trim();
                const custMobile = (customer.customer_mobile_number || customer.customer_fixed_phone_number || '').toString().trim();

                if (!custTin && !custMobile) {
                    return res.status(400).json({ ok: false, message: `TIN number and Mobile number are mandatory for customer to create Tax Invoice. Customer '${customer.customer_name}' is missing both.` });
                }
                if (!custTin) {
                    return res.status(400).json({ ok: false, message: `TIN number is mandatory for customer to create Tax Invoice. Customer '${customer.customer_name}' is missing TIN number.` });
                }
                if (!custMobile) {
                    return res.status(400).json({ ok: false, message: `Mobile number is mandatory for customer to create Tax Invoice. Customer '${customer.customer_name}' is missing Mobile number.` });
                }

                invoiceData.purchaser_tin = custTin;
            } else {
                invoiceData.purchaser_tin = bodyData.purchaser_tin || null;
                if (!invoiceData.purchaser_tin && invoiceData.customer_id) {
                    const customer = await CustomerModel.findById(invoiceData.customer_id);
                    if (customer && customer.tin_number) {
                        invoiceData.purchaser_tin = customer.tin_number;
                    }
                }
            }

            if (invoiceData.invoice_type === 'Tax Invoice' && !companyConfig.companyTIN) {
                throw new Error("System Supplier TIN is not configured. Cannot create Tax Invoice.");
            }
            invoiceData.supplier_tin = companyConfig.companyTIN;

            // --- 2. CALCULATIONS ---
            let totalValueSupply = 0;
            if (items && Array.isArray(items)) {
                items.forEach(item => {
                    const itemQty = parseFloat(item.quantity) || 0;
                    const itemPrice = parseFloat(item.price) || 0;
                    const itemDiscPct = parseFloat(item.discount_percentage) || 0;
                    const itemDiscAmt = parseFloat(item.discount_amount) || ((itemQty * itemPrice * itemDiscPct) / 100);
                    const lineAmount = (itemQty * itemPrice) - itemDiscAmt;
                    item.total = lineAmount;
                    totalValueSupply += lineAmount;
                });
            }

            // VAT Logic
            const includeVat = bodyData.include_vat !== undefined ? !!bodyData.include_vat : true;
            const vatRate = 0.18; // 18%
            const vatAmount = (invoiceData.invoice_type !== 'Non-Tax Invoice') ? (totalValueSupply * vatRate) : 0;
            const netTotal = totalValueSupply + vatAmount;

            const discountPct = parseFloat(bodyData.discount_percentage) || 0;
            const discountAmt = parseFloat(bodyData.discount_amount) || 0;
            const globalDiscount = discountAmt > 0 ? discountAmt : (netTotal * discountPct / 100);
            const discountedNetTotal = Math.max(0, netTotal - globalDiscount);

            // Dynamic Taxes Logic
            let totalTaxesAmount = 0;
            const appliedTaxes = bodyData.applied_taxes || []; // Expecting array of {id, tax_name, tax_rate}

            appliedTaxes.forEach(tax => {
                const taxAmount = discountedNetTotal * (parseFloat(tax.tax_rate) / 100);
                tax.calculated_amount = taxAmount;
                totalTaxesAmount += taxAmount;
            });

            const grandTotal = bodyData.grand_total !== undefined ? parseFloat(bodyData.grand_total) : (discountedNetTotal + totalTaxesAmount);

            // --- CREDIT LIMIT VALIDATION ---
            const isCreditPayment = String(invoiceData.payment_mode || '').toLowerCase().startsWith('credit');
            if (isCreditPayment && invoiceData.customer_id) {
                const creditSummary = await getCustomerCreditSummary(invoiceData.customer_id);
                const grandTotalNum = parseFloat(grandTotal) || 0;
                if (grandTotalNum > creditSummary.available_credit_limit) {
                    const custName = creditSummary.customer_name || 'Customer';
                    return res.status(400).json({
                        ok: false,
                        message: `Credit limit exceeded! Customer '${custName}' has an available credit limit of LKR ${creditSummary.available_credit_limit.toFixed(2)}, but invoice grand total is LKR ${grandTotalNum.toFixed(2)}.`
                    });
                }
            }

            // Assign Calculated Values
            invoiceData.sub_total = totalValueSupply; // Excl VAT
            invoiceData.vat_amount = vatAmount;
            invoiceData.include_vat = includeVat ? 1 : 0;
            invoiceData.grand_total = grandTotal;

            // Generate amount_in_words
            invoiceData.amount_in_words = numberToWords(grandTotal);

            // --- 4. DATABASE INSERTION (With Transaction) ---
            const connection = await db.getConnection();
            await connection.beginTransaction();

            try {
                // Sri Lankan Inland Revenue Department (IRD) Invoice Numbering:
                // Format: YYMMM_QQQQ_XXXX (e.g. 26SEP_JSTI_15 for Tax Invoice, 26SEP_JSIN_15 for other invoices)
                // YY = Year (2 digits), MMM = Month (3 letters uppercase), QQQQ = JSTI (Tax Invoice) or JSIN (Other Invoices)
                const dateObj = new Date(invoiceData.invoice_date);
                const yearShort = dateObj.getFullYear().toString().slice(-2);
                const monthStr = dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase();
                const prefixDate = `${yearShort}${monthStr}`;
                
                const isTaxInvoice = String(invoiceData.invoice_type || '').toLowerCase().includes('tax') && !String(invoiceData.invoice_type || '').toLowerCase().includes('non');
                const orgCode = isTaxInvoice ? "JSTI" : "JSIN";

                // Sequence Search: Query all invoices for this period and org codes (JSTI, JSIN, legacy JSBZ) to determine next sequential number
                const [allInvoices] = await connection.query(
                    "SELECT invoice_number FROM invoice WHERE invoice_number LIKE ? OR invoice_number LIKE ? OR invoice_number LIKE ? OR invoice_number LIKE ? OR invoice_number LIKE ? FOR UPDATE",
                    [
                        `${prefixDate}_JSTI_%`,
                        `${prefixDate}_JSIN_%`,
                        `${prefixDate}_JSBZ_%`,
                        `TX_${prefixDate}_%`,
                        `NT_${prefixDate}_%`
                    ]
                );

                let nextSeq = 1;
                if (allInvoices && allInvoices.length > 0) {
                    let maxSeq = 0;
                    for (const row of allInvoices) {
                        if (row.invoice_number) {
                            const parts = row.invoice_number.split('_');
                            const lastSeqStr = parts[parts.length - 1];
                            const parsed = parseInt(lastSeqStr, 10);
                            if (!isNaN(parsed) && parsed > maxSeq) {
                                maxSeq = parsed;
                            }
                        }
                    }
                    nextSeq = maxSeq + 1;
                }

                // Strict uniqueness guarantee (BUG-004)
                let finalInvoiceNumber = bodyData.invoice_number ? String(bodyData.invoice_number).trim() : '';
                if (!finalInvoiceNumber) {
                    let candidateSeq = nextSeq;
                    while (true) {
                        const candidateNumber = `${prefixDate}_${orgCode}_${candidateSeq}`;
                        const [existing] = await connection.query(
                            "SELECT id FROM invoice WHERE invoice_number = ? LIMIT 1",
                            [candidateNumber]
                        );
                        if (existing.length === 0) {
                            finalInvoiceNumber = candidateNumber;
                            break;
                        }
                        candidateSeq++;
                    }
                } else {
                    const [existing] = await connection.query(
                        "SELECT id FROM invoice WHERE invoice_number = ? LIMIT 1",
                        [finalInvoiceNumber]
                    );
                    if (existing.length > 0) {
                        await connection.rollback();
                        connection.release();
                        return res.status(400).json({
                            ok: false,
                            message: `Invoice number '${finalInvoiceNumber}' already exists. Duplicate invoice numbers are not allowed.`
                        });
                    }
                }

                invoiceData.invoice_number = finalInvoiceNumber;
                console.log("GENERATED INVOICE NUMBER (Strictly Unique IRD Compliant):", finalInvoiceNumber);

                // Resolve Sales Person (Emp No | Emp Name) from manually selected Employee
                const selectedEmployeeId = bodyData.employee_id ? parseInt(bodyData.employee_id, 10) || null : null;
                let empNo = bodyData.sales_code ? String(bodyData.sales_code).trim().slice(0, 50) : null;
                let empName = bodyData.salesman_code ? String(bodyData.salesman_code).trim().slice(0, 50) : null;

                if (selectedEmployeeId) {
                    const [empRows] = await connection.query(
                        "SELECT id, employee_reg_no, employee_fullname, employee_name_with_initial FROM employees WHERE id = ? LIMIT 1",
                        [selectedEmployeeId]
                    );
                    if (empRows.length > 0) {
                        const emp = empRows[0];
                        empNo = (emp.employee_reg_no && String(emp.employee_reg_no).trim())
                            ? String(emp.employee_reg_no).trim().slice(0, 50)
                            : `EMP-${emp.id}`;
                        const resolvedName = (emp.employee_fullname && String(emp.employee_fullname).trim())
                            || (emp.employee_name_with_initial && String(emp.employee_name_with_initial).trim())
                            || '';
                        empName = resolvedName ? resolvedName.slice(0, 50) : empName;
                    }
                }

                invoiceData.employee_id = selectedEmployeeId;
                invoiceData.sales_code = empNo || null;
                invoiceData.salesman_code = empName || null;

                // Remove temporary fields
                delete invoiceData.bill_type_id;
                delete invoiceData.special_discount;
                delete invoiceData.special_discount_reason;

                // 1. Create Invoice Header
                const [result] = await connection.query(
                    "INSERT INTO invoice (invoice_number, customer_id, customer_name, invoice_date, employee_id, do_id, dispatch_note_id, sub_total, vat_amount, grand_total, amount_in_words, invoice_type, purchaser_tin, supplier_tin, payment_mode, place_of_supply, date_of_delivery, sales_code, salesman_code, discount_percentage, discount_amount, discount, additional_info, remarks, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [
                        invoiceData.invoice_number,
                        parseInt(invoiceData.customer_id) || null,
                        invoiceData.customer_name || bodyData.customer_name || null,
                        invoiceData.invoice_date,
                        invoiceData.employee_id,
                        invoiceData.do_id || null,
                        invoiceData.dispatch_note_id || null,
                        invoiceData.sub_total,
                        invoiceData.vat_amount,
                        invoiceData.grand_total,
                        invoiceData.amount_in_words,
                        invoiceData.invoice_type,
                        invoiceData.purchaser_tin || null,
                        invoiceData.supplier_tin || null,
                        invoiceData.payment_mode || null,
                        invoiceData.place_of_supply || null,
                        invoiceData.date_of_delivery || null,
                        invoiceData.sales_code,
                        invoiceData.salesman_code,
                        Math.max(0, parseFloat(bodyData.discount_percentage) || 0),
                        Math.max(0, parseFloat(bodyData.discount_amount) || 0),
                        Math.max(0, parseFloat(bodyData.discount) || 0),
                        bodyData.additional_info || bodyData.additional_information || invoiceData.additional_info || null,
                        bodyData.remarks || invoiceData.remarks || null,
                        req.user?.id || invoiceData.created_by || null,
                        new Date()
                    ]
                );
                const invoiceId = result.insertId;

                // 2. Create Items & Update Linked Docs
                if (items && Array.isArray(items)) {
                    for (const item of items) {
                        const itemDiscPct = Math.max(0, parseFloat(item.discount_percentage) || 0);
                        const itemDiscAmt = Math.max(0, parseFloat(item.discount_amount) || 0);
                        const whId = item.warehouse_id || item.warehouseId || null;
                        const whName = item.warehouse_name || item.warehouseName || null;
                        const locCode = item.location_code || item.locationCode || null;

                        await connection.query(
                            "INSERT INTO invoice_items (invoice_id, item_id, item_name, quantity, uom, price, discount_percentage, discount_amount, total, warehouse_id, warehouse_name, location_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            [invoiceId, item.item_id, item.item_name, item.quantity, item.uom, item.price, itemDiscPct, itemDiscAmt, item.total, whId, whName, locCode]
                        );

                        // Update Invoiced Quantity in Source Docs
                        if (invoiceData.dispatch_note_id) {
                            await connection.query(
                                "UPDATE dispatch_note_items SET invoiced_qty = invoiced_qty + ? WHERE dispatch_note_id = ? AND item_id = ?",
                                [item.quantity, invoiceData.dispatch_note_id, item.item_id]
                            );
                        }
                    }
                }

                // 3. Status Updates for CRM Requests
                if (req.body.crm_request_id) {
                    await connection.query(
                        "UPDATE crm_purchase_requests SET status = ?, sales_order_id = ? WHERE id = ?",
                        ['Converted', invoiceId, req.body.crm_request_id]
                    );
                }

                // 3b. Status Updates for Converted Proforma Invoice
                if (req.body.proforma_id) {
                    await connection.query(
                        `UPDATE proforma_invoices
                         SET status = 'Converted',
                             converted_invoice_id = ?,
                             converted_invoice_number = ?,
                             converted_at = NOW(),
                             updated_by = ?
                         WHERE id = ? AND deleted_at IS NULL`,
                        [invoiceId, invoiceData.invoice_number, req.user?.id || null, req.body.proforma_id]
                    );
                }

                // 3. Status Updates for Source Docs
                if (invoiceData.dispatch_note_id) {
                    const [dnItems] = await connection.query(
                        "SELECT SUM(quantity) as total_qty, SUM(invoiced_qty) as total_invoiced FROM dispatch_note_items WHERE dispatch_note_id = ?",
                        [invoiceData.dispatch_note_id]
                    );
                    const { total_qty, total_invoiced } = dnItems[0];
                    const status = total_invoiced >= total_qty ? 'Fulfilled' : (total_invoiced > 0 ? 'Partial' : 'Open');
                    await connection.query("UPDATE dispatch_notes SET status = ? WHERE id = ?", [status, invoiceData.dispatch_note_id]);
                }

                if (invoiceData.do_id) {
                    await connection.query("UPDATE delivery_orders SET status = 1 WHERE id = ?", [invoiceData.do_id]);
                }

                // 4. Create Applied Taxes
                if (appliedTaxes && Array.isArray(appliedTaxes)) {
                    for (const tax of appliedTaxes) {
                        await connection.query(
                            "INSERT INTO invoice_applied_taxes (invoice_id, tax_id, tax_name, tax_rate, tax_amount) VALUES (?, ?, ?, ?, ?)",
                            [invoiceId, tax.tax_id || tax.id, tax.tax_name, tax.tax_rate, tax.calculated_amount]
                        );
                    }
                }

                const createdByUserId = req.user?.id || (parseInt(invoiceData.created_by, 10) || null);

                // 5. Auto-generate Referenced Sales Order
                let autoSalesOrderId = null;
                let autoSoNumber = null;
                try {
                    const SalesOrderModel = require("../sales_order/sales_order.model");
                    autoSoNumber = await SalesOrderModel._generateNextCode({ connection });

                    const soInfo = req.body.so_delivery_info || req.body.sales_order_info || req.body.delivery_info || {};

                    const [soRes] = await connection.query(
                        `INSERT INTO sales_orders 
                            (sales_order_number, invoice_id, customer_id, so_date, receiver_name, delivery_place, delivery_address, delivery_date, remarks, status, created_by, created_at) 
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, NOW())`,
                        [
                            autoSoNumber, 
                            invoiceId, 
                            parseInt(invoiceData.customer_id, 10) || 0, 
                            soInfo.so_date || invoiceData.invoice_date,
                            soInfo.receiver_name || req.body.receiver_name || null,
                            soInfo.delivery_place || req.body.delivery_place || null,
                            soInfo.delivery_address || req.body.delivery_address || null,
                            soInfo.delivery_date || req.body.delivery_date || null,
                            soInfo.remarks || req.body.remarks || `Generated from Invoice #${invoiceData.invoice_number}`,
                            createdByUserId
                        ]
                    );
                    autoSalesOrderId = soRes.insertId;

                    if (items && Array.isArray(items)) {
                        for (const item of items) {
                            if (!item.item_id) continue;
                            const whId = item.warehouse_id || item.warehouseId || null;
                            const whName = item.warehouse_name || item.warehouseName || null;
                            const locCode = item.location_code || item.locationCode || null;
                            await connection.query(
                                "INSERT INTO sales_order_items (sales_order_id, item_id, item_name, quantity, uom, warehouse_id, warehouse_name, location_code, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                                [autoSalesOrderId, item.item_id, item.item_name || '', item.quantity, item.uom || null, whId, whName, locCode, createdByUserId]
                            );
                        }
                    }
                } catch (soErr) {
                    console.error("AUTO SALES ORDER CREATION ERROR:", soErr);
                }

                // 6. Auto-generate Location-Wise Delivery Orders (DOs) when not already created from an existing DO
                const createdDeliveryOrders = [];
                if (!invoiceData.do_id) {
                    try {
                        const DeliveryOrderModel = require("../delivery_order/delivery_order.model");
                        const doLogisticsMap = req.body.do_logistics || req.body.delivery_order_logistics || {};

                        // For agents, enforce that delivery orders and warehouse movements only happen within the agent's assigned warehouses
                        let agentWhIds = [];
                        let defaultAgentWh = null;
                        if (isAgentInvoice && req.user?.id) {
                            const [agentWhs] = await connection.query(
                                `SELECT aw.warehouse_id, aw.is_primary, w.warehouse_name 
                                 FROM agent_warehouses aw 
                                 JOIN agents a ON aw.agent_id = a.id 
                                 JOIN warehouses w ON aw.warehouse_id = w.id
                                 WHERE a.user_id = ?`,
                                [req.user.id]
                            );
                            if (agentWhs && agentWhs.length > 0) {
                                agentWhIds = agentWhs.map(w => w.warehouse_id);
                                defaultAgentWh = agentWhs.find(w => w.is_primary) || agentWhs[0];
                            }
                        }

                        const warehouseGroups = {};
                        if (items && Array.isArray(items)) {
                            for (const item of items) {
                                if (!item.item_id) continue;
                                let whIdKey = item.warehouse_id || item.warehouseId || 0;
                                let whNameKey = item.warehouse_name || item.warehouseName || 'Main Warehouse';

                                if (isAgentInvoice && agentWhIds.length > 0) {
                                    if (!whIdKey || !agentWhIds.includes(parseInt(whIdKey))) {
                                        whIdKey = defaultAgentWh.warehouse_id;
                                        whNameKey = defaultAgentWh.warehouse_name;
                                        item.warehouse_id = whIdKey;
                                        item.warehouse_name = whNameKey;
                                    }
                                }

                                if (!warehouseGroups[whIdKey]) {
                                    warehouseGroups[whIdKey] = {
                                        warehouse_id: whIdKey === 0 ? null : whIdKey,
                                        warehouse_name: whNameKey,
                                        items: []
                                    };
                                }
                                warehouseGroups[whIdKey].items.push(item);
                            }
                        }

                        for (const groupKey of Object.keys(warehouseGroups)) {
                            const group = warehouseGroups[groupKey];
                            const autoDoNumber = await DeliveryOrderModel._generateNextCode({ connection });

                            // Find specific DO logistics info for this warehouse, fallback to default/body
                            const whDoLogistics =
                                doLogisticsMap[groupKey] ||
                                (group.warehouse_id ? doLogisticsMap[group.warehouse_id] : doLogisticsMap['default']) ||
                                req.body.do_logistics_default ||
                                {};
                            const vehicleNo = whDoLogistics.vehicle_number || req.body.vehicle_number || null;
                            const receiverName = whDoLogistics.receiver_name || req.body.receiver_name || null;
                            const nicNo = whDoLogistics.nic_no || whDoLogistics.receiver_nic || req.body.nic_no || null;
                            const doRemarks = whDoLogistics.remarks || `Auto-generated Delivery Order for ${group.warehouse_name}`;

                            const [doRes] = await connection.query(
                                `INSERT INTO delivery_orders 
                                    (do_number, customer_id, customer_name, do_date, ref_number, invoice_id, warehouse_id, vehicle_number, receiver_name, nic_no, remarks, status, created_by, created_at) 
                                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, NOW())`,
                                [
                                    autoDoNumber,
                                    parseInt(invoiceData.customer_id) || null,
                                    invoiceData.customer_name || bodyData.customer_name || null,
                                    invoiceData.invoice_date,
                                    invoiceData.invoice_number,
                                    invoiceId,
                                    group.warehouse_id,
                                    vehicleNo,
                                    receiverName,
                                    nicNo,
                                    doRemarks,
                                    createdByUserId
                                ]
                            );
                            const createdDoId = doRes.insertId;
                            createdDeliveryOrders.push({ id: createdDoId, do_number: autoDoNumber, warehouse_id: group.warehouse_id });

                            for (const groupItem of group.items) {
                                await connection.query(
                                    "INSERT INTO delivery_order_items_detail (delivery_order_id, item_id, item_name, quantity, ordered_quantity, uom, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
                                    [createdDoId, groupItem.item_id, groupItem.item_name || '', groupItem.quantity, groupItem.quantity, groupItem.uom || null, createdByUserId]
                                );
                            }
                        }
                    } catch (doErr) {
                        console.error("AUTO DO CREATION ERROR:", doErr);
                    }
                }

                await connection.commit();

                res.status(201).json({
                    success: true,
                    message: "Invoice created successfully",
                    id: invoiceId,
                    invoice_number: invoiceData.invoice_number,
                    amount_in_words: invoiceData.amount_in_words,
                    sales_order_id: autoSalesOrderId,
                    sales_order_number: autoSoNumber,
                    delivery_orders: createdDeliveryOrders
                });

                // Email Logic (Async)
                if (invoiceData.customer_id) {
                    InvoiceController._sendInvoiceEmail({
                        ...invoiceData,
                        invoice_number: invoiceData.invoice_number
                    }, invoiceData.customer_id).catch(e => console.error("Email Error:", e));
                }

            } catch (err) {
                await connection.rollback();
                if (err.code === 'ER_DUP_ENTRY' || err.message?.includes('Duplicate entry')) {
                    return res.status(400).json({
                        ok: false,
                        message: "Invoice number already exists. Duplicate invoice numbers are not allowed.",
                        code: 'ER_DUP_ENTRY'
                    });
                }
                throw err;
            } finally {
                connection.release();
            }


        } catch (err) {
            console.error("CREATE INVOICE ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err.message,
                code: err.code
            });
        }
    },

    update: async (req, res) => {
        const { id } = req.params;
        const { items, applied_taxes, ...bodyData } = req.body;

        // --- 0. DISCOUNT VALIDATION (Disallow negative discounts) ---
        if (
            (bodyData.discount_percentage !== undefined && parseFloat(bodyData.discount_percentage) < 0) ||
            (bodyData.discount_amount !== undefined && parseFloat(bodyData.discount_amount) < 0) ||
            (bodyData.discount !== undefined && parseFloat(bodyData.discount) < 0)
        ) {
            return res.status(400).json({ ok: false, message: "Discount value must be a positive value" });
        }

        if (items && Array.isArray(items)) {
            for (const item of items) {
                if (
                    (item.discount_percentage !== undefined && parseFloat(item.discount_percentage) < 0) ||
                    (item.discount_amount !== undefined && parseFloat(item.discount_amount) < 0)
                ) {
                    return res.status(400).json({ ok: false, message: "Item discount value must be a positive value" });
                }
            }
        }

        if (bodyData.invoice_type === 'Tax Invoice') {
            if (!bodyData.customer_id) {
                return res.status(400).json({ ok: false, message: "Customer is mandatory for Tax Invoice" });
            }
            const customer = await CustomerModel.findById(bodyData.customer_id);
            if (!customer) {
                return res.status(400).json({ ok: false, message: "Invalid Customer ID" });
            }

            const custTin = (bodyData.purchaser_tin || customer.tin_number || customer.customer_vat_number || '').toString().trim();
            const custMobile = (customer.customer_mobile_number || customer.customer_fixed_phone_number || '').toString().trim();

            if (!custTin && !custMobile) {
                return res.status(400).json({ ok: false, message: `TIN number and Mobile number are mandatory for customer to create Tax Invoice. Customer '${customer.customer_name}' is missing both.` });
            }
            if (!custTin) {
                return res.status(400).json({ ok: false, message: `TIN number is mandatory for customer to create Tax Invoice. Customer '${customer.customer_name}' is missing TIN number.` });
            }
            if (!custMobile) {
                return res.status(400).json({ ok: false, message: `Mobile number is mandatory for customer to create Tax Invoice. Customer '${customer.customer_name}' is missing Mobile number.` });
            }
        }

        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // 1. Calculate values
            let totalValueSupply = 0;
            if (items && Array.isArray(items)) {
                items.forEach(item => {
                    const itemQty = parseFloat(item.quantity) || 0;
                    const itemPrice = parseFloat(item.price) || 0;
                    const itemDiscPct = parseFloat(item.discount_percentage) || 0;
                    const itemDiscAmt = parseFloat(item.discount_amount) || ((itemQty * itemPrice * itemDiscPct) / 100);
                    const lineAmount = (itemQty * itemPrice) - itemDiscAmt;
                    item.total = lineAmount;
                    totalValueSupply += lineAmount;
                });
            }

            const includeVat = bodyData.include_vat !== undefined ? !!bodyData.include_vat : true;
            const vatRate = 0.18;
            const vatAmount = (bodyData.invoice_type !== 'Non-Tax Invoice') ? (totalValueSupply * vatRate) : 0;
            const netTotal = totalValueSupply + vatAmount;

            const discountPct = parseFloat(bodyData.discount_percentage) || 0;
            const discountAmt = parseFloat(bodyData.discount_amount) || 0;
            const globalDiscount = discountAmt > 0 ? discountAmt : (netTotal * discountPct / 100);
            const discountedNetTotal = Math.max(0, netTotal - globalDiscount);

            let totalTaxesAmount = 0;
            const taxes = applied_taxes || [];
            taxes.forEach(tax => {
                const taxAmount = discountedNetTotal * (parseFloat(tax.tax_rate) / 100);
                tax.calculated_amount = taxAmount;
                totalTaxesAmount += taxAmount;
            });

            const grandTotal = bodyData.grand_total !== undefined ? parseFloat(bodyData.grand_total) : (discountedNetTotal + totalTaxesAmount);

            // --- CREDIT LIMIT VALIDATION ---
            const isCreditPayment = String(bodyData.payment_mode || '').toLowerCase().startsWith('credit');
            if (isCreditPayment && bodyData.customer_id) {
                const existingInvoice = await InvoiceModel.findById(id);
                let prevCreditAmount = 0;
                if (existingInvoice && String(existingInvoice.payment_mode || '').toLowerCase().startsWith('credit')) {
                    prevCreditAmount = parseFloat(existingInvoice.grand_total) || 0;
                }

                const creditSummary = await getCustomerCreditSummary(bodyData.customer_id);
                const effectiveAvailable = creditSummary.available_credit_limit + prevCreditAmount;
                const grandTotalNum = parseFloat(grandTotal) || 0;

                if (grandTotalNum > effectiveAvailable) {
                    const custName = creditSummary.customer_name || 'Customer';
                    return res.status(400).json({
                        ok: false,
                        message: `Credit limit exceeded! Customer '${custName}' has an available credit limit of LKR ${effectiveAvailable.toFixed(2)}, but invoice grand total is LKR ${grandTotalNum.toFixed(2)}.`
                    });
                }
            }

            const invoiceData = {
                ...bodyData,
                sub_total: totalValueSupply,
                vat_amount: vatAmount,
                include_vat: includeVat ? 1 : 0,
                grand_total: grandTotal,
                amount_in_words: numberToWords(grandTotal)
            };

            // Remove non-db / auditing fields
            const cleanedInvoiceData = InvoiceModel._normalizeForDb(invoiceData);
            delete cleanedInvoiceData.bill_type_id;
            delete cleanedInvoiceData.special_discount;
            delete cleanedInvoiceData.special_discount_reason;
            delete cleanedInvoiceData.crm_request_id;
            delete cleanedInvoiceData.id;
            delete cleanedInvoiceData.created_by_name;
            delete cleanedInvoiceData.creator_name;
            cleanedInvoiceData.customer_name = bodyData.customer_name !== undefined ? (bodyData.customer_name ? String(bodyData.customer_name).trim() : null) : (cleanedInvoiceData.customer_name || null);
            cleanedInvoiceData.customer_id = bodyData.customer_id ? (parseInt(bodyData.customer_id) || null) : null;
            delete cleanedInvoiceData.customer_tin;
            delete cleanedInvoiceData.customer_address;
            delete cleanedInvoiceData.customer_email;
            delete cleanedInvoiceData.customer_tel;
            delete cleanedInvoiceData.user_id_time;
            delete cleanedInvoiceData.salesperson_emp_no;
            delete cleanedInvoiceData.salesperson_name;

            // Resolve Sales Person (Emp No | Emp Name) on update if employee_id is supplied
            if (bodyData.employee_id !== undefined) {
                const updatedEmpId = bodyData.employee_id ? (parseInt(bodyData.employee_id, 10) || null) : null;
                cleanedInvoiceData.employee_id = updatedEmpId;
                if (updatedEmpId) {
                    const [empRows] = await connection.query(
                        "SELECT id, employee_reg_no, employee_fullname, employee_name_with_initial FROM employees WHERE id = ? LIMIT 1",
                        [updatedEmpId]
                    );
                    if (empRows.length > 0) {
                        const emp = empRows[0];
                        cleanedInvoiceData.sales_code = (emp.employee_reg_no && String(emp.employee_reg_no).trim())
                            ? String(emp.employee_reg_no).trim().slice(0, 50)
                            : `EMP-${emp.id}`;
                        const resolvedName = (emp.employee_fullname && String(emp.employee_fullname).trim())
                            || (emp.employee_name_with_initial && String(emp.employee_name_with_initial).trim())
                            || '';
                        cleanedInvoiceData.salesman_code = resolvedName ? resolvedName.slice(0, 50) : null;
                    }
                } else {
                    cleanedInvoiceData.sales_code = bodyData.sales_code ? String(bodyData.sales_code).trim().slice(0, 50) : null;
                    cleanedInvoiceData.salesman_code = bodyData.salesman_code ? String(bodyData.salesman_code).trim().slice(0, 50) : null;
                }
            } else {
                if (cleanedInvoiceData.sales_code) cleanedInvoiceData.sales_code = String(cleanedInvoiceData.sales_code).trim().slice(0, 50);
                if (cleanedInvoiceData.salesman_code) cleanedInvoiceData.salesman_code = String(cleanedInvoiceData.salesman_code).trim().slice(0, 50);
            }

            // Add Audit info
            if (req.user && req.user.id) {
                cleanedInvoiceData.updated_by = req.user.id;
            }

            // 2. Update Invoice Header
            await connection.query("UPDATE invoice SET ? WHERE id = ?", [cleanedInvoiceData, id]);

            // 3. Update Items (delete old and insert new)
            await connection.query("DELETE FROM invoice_items WHERE invoice_id = ?", [id]);
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    const itemDiscPct = Math.max(0, parseFloat(item.discount_percentage) || 0);
                    const itemDiscAmt = Math.max(0, parseFloat(item.discount_amount) || 0);
                    const whId = item.warehouse_id || item.warehouseId || null;
                    const whName = item.warehouse_name || item.warehouseName || null;
                    const locCode = item.location_code || item.locationCode || null;
                    await connection.query(
                        "INSERT INTO invoice_items (invoice_id, item_id, item_name, quantity, uom, price, discount_percentage, discount_amount, total, warehouse_id, warehouse_name, location_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        [id, item.item_id, item.item_name, item.quantity, item.uom, item.price, itemDiscPct, itemDiscAmt, item.total, whId, whName, locCode]
                    );
                }
            }

            // 4. Update Applied Taxes (delete old and insert new)
            await connection.query("DELETE FROM invoice_applied_taxes WHERE invoice_id = ?", [id]);
            if (taxes && Array.isArray(taxes)) {
                for (const tax of taxes) {
                    await connection.query(
                        "INSERT INTO invoice_applied_taxes (invoice_id, tax_id, tax_name, tax_rate, tax_amount) VALUES (?, ?, ?, ?, ?)",
                        [id, tax.tax_id || tax.id, tax.tax_name, tax.tax_rate, tax.calculated_amount || tax.tax_amount]
                    );
                }
            }

            await connection.commit();
            res.json({ success: true, message: "Invoice updated successfully" });

        } catch (err) {
            await connection.rollback();
            console.error("UPDATE INVOICE ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    post: async (req, res) => {
        const { id } = req.params;
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // 1. Check current status
            const [rows] = await connection.query("SELECT status, invoice_number FROM invoice WHERE id = ? FOR UPDATE", [id]);
            if (rows.length === 0) throw new Error("Invoice not found");
            const invoice = rows[0];

            if (invoice.status !== 1) { // 1=Draft
                throw new Error("Only Draft invoices can be posted.");
            }

            // 2. Update Status to Posted (2)
            // Posted means "Finalized/Unpaid". It is legally binding now.
            await connection.query("UPDATE invoice SET status = 2 WHERE id = ?", [id]);

            await connection.commit();
            res.json({
                success: true,
                message: "Invoice Posted Successfully",
                status: 2,
                invoice_number: invoice.invoice_number
            });

        } catch (err) {
            await connection.rollback();
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    // Override getById to include items
    getById: async (req, res) => {
        try {
            const { id } = req.params;

             const [invoices] = await db.query(`
                SELECT i.*, COALESCE(NULLIF(i.customer_name, ''), c.customer_name) as customer_name, COALESCE(i.purchaser_tin, c.tin_number) as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') as creator_name,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') as created_by_name,
                       COALESCE(NULLIF(emp.employee_reg_no, ''), i.sales_code) as salesperson_emp_no,
                       COALESCE(NULLIF(emp.employee_fullname, ''), NULLIF(emp.employee_name_with_initial, ''), i.salesman_code) as salesperson_name
                FROM invoice i
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN users u ON i.created_by = u.id
                LEFT JOIN employees emp ON i.employee_id = emp.id
                WHERE i.id = ?
            `, [id]);
            
            if (invoices.length === 0) {
                return res.status(404).json({ message: "Invoice not found" });
            }
            const invoice = invoices[0];

            // Fetch items with stock_number
            const [items] = await db.query(`
                SELECT ii.*, s.stock_number 
                FROM invoice_items ii 
                LEFT JOIN stock_items s ON ii.item_id = s.id 
                WHERE ii.invoice_id = ?
            `, [id]);

            // Fetch applied taxes
            const [applied_taxes] = await db.query("SELECT * FROM invoice_applied_taxes WHERE invoice_id = ?", [id]);

            // 1. Payment summary
            const [payments] = await db.query(
                `SELECT pl.id, pl.deposit_id, pl.allocated_amount, pl.created_at, pd.payment_mode, pd.deposit_code, pd.received_date
                 FROM payment_lines pl
                 LEFT JOIN payment_deposits pd ON pl.deposit_id = pd.id
                 WHERE pl.invoice_id = ? AND pl.deleted_at IS NULL`,
                [id]
            );
            const totalPaid = payments.reduce((sum, p) => sum + (parseFloat(p.allocated_amount) || 0), 0);
            const grandTotal = parseFloat(invoice.grand_total) || 0;
            const outstandingAmount = Math.max(0, grandTotal - totalPaid);

            // 2. Linked Balance Orders
            const [balanceOrders] = await db.query(
                `SELECT id, bo_number, bo_date, status FROM balance_orders 
                 WHERE (invoice_id = ? OR invoice_id = ?) AND deleted_at IS NULL ORDER BY id DESC`,
                [id, invoice.invoice_number]
            );

            // 3. Linked Credit Notes (match linked_invoice_id OR invoice_no)
            const [creditNotes] = await db.query(
                `SELECT id, credit_note_no, credit_note_date, grand_total, credit_note_type, invoice_no, return_id 
                 FROM credit_notes 
                 WHERE (linked_invoice_id = ? OR invoice_no = ?) AND deleted_at IS NULL ORDER BY id DESC`,
                [id, invoice.invoice_number]
            );

            // 4. Linked Special Discounts
            const [specialDiscounts] = await db.query(
                `SELECT id, discount_date, amount, reason FROM special_discounts 
                 WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY id DESC`,
                [id]
            );

            // 5. Linked Material Returns (MRS)
            const [materialReturns] = await db.query(
                `SELECT id, return_number, return_date, remarks FROM material_returns 
                 WHERE (invoice_id = ? OR invoice_id = ?) AND deleted_at IS NULL ORDER BY id DESC`,
                [id, invoice.invoice_number]
            );

            // 6. Fulfillment summary from items
            const totalQty = (items || []).reduce((sum, it) => sum + (parseFloat(it.quantity) || 0), 0);
            const deliveredQty = (items || []).reduce((sum, it) => sum + (parseFloat(it.delivered_qty) || 0), 0);
            const returnedQty = (items || []).reduce((sum, it) => sum + (parseFloat(it.returned_qty) || 0), 0);

            const payload = {
                ...invoice,
                items,
                applied_taxes,
                total_paid: totalPaid,
                outstanding_amount: outstandingAmount,
                payments,
                total_qty: totalQty,
                delivered_qty: deliveredQty,
                returned_qty: returnedQty,
                balance_orders: balanceOrders,
                credit_notes: creditNotes,
                special_discounts: specialDiscounts,
                material_returns: materialReturns,
                has_bo: balanceOrders.length > 0 && balanceOrders.some(b => b.status !== 'Closed'),
                has_credit_note: creditNotes.length > 0,
                has_special_discount: specialDiscounts.length > 0,
                has_mrs: materialReturns.length > 0,
                bo_count: balanceOrders.length,
                cn_count: creditNotes.length,
                sd_count: specialDiscounts.length,
                mr_count: materialReturns.length
            };

            res.json({
                ok: true,
                data: payload,
                ...payload
            });

        } catch (err) {
            console.error("GET INVOICE ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
                code: err?.code,
            });
        }
    },

    getPendingItems: async (req, res) => {
        try {
            const { id } = req.params;

            // 1. Get Invoice Header
            const [invoices] = await db.query(`
                SELECT i.*, COALESCE(NULLIF(i.customer_name, ''), c.customer_name) as customer_name
                FROM invoice i
                LEFT JOIN customers c ON i.customer_id = c.id
                WHERE i.id = ?
            `, [id]);
            if (invoices.length === 0) {
                return res.status(404).json({ message: "Invoice not found" });
            }
            const invoice = invoices[0];

            // 2. Get Items where delivered_qty < quantity
            const [items] = await db.query(
                "SELECT *, (quantity - delivered_qty) as pending_qty FROM invoice_items WHERE invoice_id = ? AND (quantity - delivered_qty) > 0",
                [id]
            );

            res.json({ ...invoice, items });

        } catch (err) {
            console.error("GET PENDING ITEMS ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
            });
        }
    },

    sendEmailTrigger: async (req, res) => {
        try {
            const { id } = req.params;
            const { pdfBase64 } = req.body;

            console.log(`Triggering manual email for Invoice ID: ${id}`);
            console.log("Request Body Keys:", Object.keys(req.body));
            console.log("PDF Base64 Length:", pdfBase64 ? pdfBase64.length : "UNDEFINED/NULL");

            // Fetch Invoice
            const [invoices] = await db.query("SELECT * FROM invoice WHERE id = ?", [id]);
            if (invoices.length === 0) {
                return res.status(404).json({ message: "Invoice not found" });
            }
            const invoice = invoices[0];

            if (!invoice.customer_id) {
                return res.status(400).json({ message: "Invoice has no customer linked" });
            }

            // Fetch items if missing
            let items = invoice.items;
            if ((!items || items.length === 0) && invoice.id) {
                const [dbItems] = await db.query(`
                    SELECT ii.*, s.stock_number 
                    FROM invoice_items ii 
                    LEFT JOIN stock_items s ON ii.item_id = s.id 
                    WHERE ii.invoice_id = ?
                `, [invoice.id]);
                items = dbItems;
            }

            // Prepare attachments if PDF provided
            const attachments = [];
            if (pdfBase64) {
                console.log("PDF Base64 START:", pdfBase64.substring(0, 50));
                const base64Data = pdfBase64.split(',').pop();

                attachments.push({
                    filename: `Invoice_${invoice.invoice_number}.pdf`,
                    content: Buffer.from(base64Data, 'base64'),
                    contentType: 'application/pdf'
                });
            }

            // Send Email
            await InvoiceController._sendInvoiceEmail({ ...invoice, items }, invoice.customer_id, attachments);

            res.json({ success: true, message: "Email sent successfully" });

        } catch (err) {
            console.error("SEND EMAIL ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
            });
        }
    },

    _sendInvoiceEmail: async (invoiceData, customerId, attachments = []) => {
        console.log("sending Email helper invoked. Customer ID:", customerId);
        try {
            const customer = await CustomerModel.findById(customerId);

            const toEmail = customer.email || customer.customer_email;

            if (customer && toEmail) {
                console.log("Sending email to:", toEmail);

                // Fetch items if not attached to invoiceData
                let items = invoiceData.items;
                if ((!items || items.length === 0) && invoiceData.id) {
                    const [dbItems] = await db.query(`
                        SELECT ii.*, s.stock_number 
                        FROM invoice_items ii 
                        LEFT JOIN stock_items s ON ii.item_id = s.id 
                        WHERE ii.invoice_id = ?
                    `, [invoiceData.id]);
                    items = dbItems;
                }

                // Determine Title
                const isTaxInvoice = invoiceData.invoice_type === 'Tax Invoice';
                const title = isTaxInvoice ? "TAX INVOICE" : "INVOICE";

                const fmtEmailDate = (d) => {
                    if (!d) return 'N/A';
                    const parts = String(d).split('T')[0].split(/[-/]/);
                    if (parts.length === 3) {
                        const [y, m, day] = parts;
                        return `${m.padStart(2, '0')}/${day.padStart(2, '0')}/${y}`;
                    }
                    const dt = new Date(d);
                    if (isNaN(dt.getTime())) return String(d);
                    const mm = String(dt.getMonth() + 1).padStart(2, '0');
                    const dd = String(dt.getDate()).padStart(2, '0');
                    return `${mm}/${dd}/${dt.getFullYear()}`;
                };

                // Prepare HTML
                const htmlContent = `
                    <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; border: 1px solid #ccc; padding: 20px;">
                        
                        <!-- Header -->
                        <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                            <div>
                                <h2 style="margin: 0;">${companyConfig.companyName}</h2>
                                <p style="margin: 5px 0;">${companyConfig.companyAddress}</p>
                                <p style="margin: 5px 0;">Tel: ${companyConfig.companyPhone}</p>
                                ${isTaxInvoice ? `<p style="margin: 5px 0; font-weight: bold;">VAT TIN: ${invoiceData.supplier_tin || companyConfig.companyTIN}</p>` : ''}
                            </div>
                            <div style="text-align: right;">
                                <h1 style="margin: 0; color: #333;">${title}</h1>
                                <p style="margin: 5px 0;"><strong>Invoice No:</strong> ${invoiceData.invoice_number}</p>
                                <p style="margin: 5px 0;"><strong>Date:</strong> ${fmtEmailDate(invoiceData.invoice_date)}</p>
                                ${(invoiceData.sales_code || invoiceData.salesman_code) ? `<p style="margin: 5px 0;"><strong>Sales Code:</strong> ${[invoiceData.sales_code, invoiceData.salesman_code].filter(Boolean).join(' | ')}</p>` : ''}
                            </div>
                        </div>

                        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">

                        <!-- Customer Details -->
                        <div style="margin-bottom: 20px;">
                            <p><strong>Bill To:</strong></p>
                            <p style="margin: 0; font-weight: bold;">${customer.customer_name || 'Valued Customer'}</p>
                            ${customer.address ? `<p style="margin: 5px 0;">${customer.address}</p>` : ''}
                            <p style="margin: 5px 0;">Tel: ${customer.customer_phone || customer.phone || 'N/A'}</p>
                            ${isTaxInvoice ? `<p style="margin: 5px 0; font-weight: bold;">Purchaser TIN: ${invoiceData.purchaser_tin || customer.tin_number || 'N/A'}</p>` : ''}
                        </div>

                        <!-- Supply Details -->
                        ${isTaxInvoice ? `
                        <div style="margin-bottom: 20px; font-size: 0.9em; color: #555;">
                            <p style="margin: 0;"><strong>Place of Supply:</strong> ${invoiceData.place_of_supply || 'N/A'} | <strong>Date of Delivery:</strong> ${fmtEmailDate(invoiceData.date_of_delivery)}</p>
                        </div>
                        ` : ''}

                        <!-- Items Table -->
                        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                            <thead>
                                <tr style="background-color: #f8f8f8; text-align: left;">
                                    <th style="padding: 10px; border-bottom: 2px solid #ddd;">Description</th>
                                    <th style="padding: 10px; border-bottom: 2px solid #ddd;">U/M</th>
                                    <th style="padding: 10px; border-bottom: 2px solid #ddd; text-align: right;">Qty</th>
                                    <th style="padding: 10px; border-bottom: 2px solid #ddd; text-align: right;">Price</th>
                                    <th style="padding: 10px; border-bottom: 2px solid #ddd; text-align: right;">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${items && items.length > 0 ? items.map(item => `
                                    <tr>
                                        <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.item_name || item.item_id}</td>
                                        <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.uom || '-'}</td>
                                        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${item.quantity || 0}</td>
                                        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${Number(item.price || item.unit_price || 0).toFixed(2)}</td>
                                        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${Number(item.total || 0).toFixed(2)}</td>
                                    </tr>
                                `).join('') : `
                                    <tr>
                                        <td colspan="5" style="padding: 20px; text-align: center; color: #777;">(See attached PDF for full item details)</td>
                                    </tr>
                                `}
                            </tbody>
                        </table>

                        <!-- Totals -->
                        <div style="text-align: right;">
                            <p style="margin: 5px 0;">Total Value: ${(Number(invoiceData.grand_total || 0) - Number(invoiceData.vat_amount || 0)).toFixed(2)}</p>
                            ${isTaxInvoice ? `<p style="margin: 5px 0;">VAT (18%): ${Number(invoiceData.vat_amount || 0).toFixed(2)}</p>` : ''}
                            <h3 style="margin: 10px 0 5px 0;">Total: ${Number(invoiceData.grand_total || 0).toFixed(2)}</h3>
                            <p style="margin: 0; font-style: italic; font-size: 0.9em; color: #555;">${invoiceData.amount_in_words || ''}</p>
                        </div>

                        <br>
                        <p style="text-align: center; color: #999; font-size: 0.8em;">Thank you for your business!</p>
                    </div>
                `;

                const result = await MailService.sendEmail({
                    to: toEmail,
                    subject: `${title} #${invoiceData.invoice_number || 'New'} From ${companyConfig.companyName}`,
                    html: htmlContent,
                    attachments: attachments
                });
                if (result && result.success) {
                    console.log(`Invoice email sent to ${toEmail}`);
                    return { success: true };
                } else {
                    console.warn(`Failed to send invoice email to ${toEmail}:`, result?.error);
                    throw new Error(result?.error || `Failed to send email to ${toEmail}`);
                }
            } else {
                console.log(`No email found for customer ID ${customerId}`);
                throw new Error(`Customer (ID ${customerId}) has no email address configured.`);
            }
        } catch (emailErr) {
            console.error("Email Helper Error:", emailErr);
            throw emailErr;
        }
    }
};

module.exports = InvoiceController;
