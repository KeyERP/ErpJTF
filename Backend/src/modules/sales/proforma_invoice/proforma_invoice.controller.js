const { makeBaseController } = require("../../master/_shared/base.controller");
const ProformaInvoiceModel = require("./proforma_invoice.model");
const CustomerModel = require("../../master/customer/customer.model");
const MailService = require("../../../utils/mail.service");
const db = require("../../../config/db");
const companyConfig = require("../../../config/company.config");
const numberToWords = require("../../../utils/numberToWords");

const baseController = makeBaseController(ProformaInvoiceModel);

/**
 * Compute supply subtotal, 18% VAT, global discount, custom taxes, and grand total
 * using the same pricing rules as invoices without locking stock or credit limits.
 */
function calculateProformaTotals(bodyData, items = []) {
    let subTotal = 0;
    const normalizedItems = (Array.isArray(items) ? items : [])
        .filter((it) => it && it.item_id)
        .map((item) => {
            const qty = Math.max(0, parseFloat(item.quantity) || 0);
            const price = Math.max(0, parseFloat(item.price) || 0);
            const discPct = Math.max(0, parseFloat(item.discount_percentage) || 0);
            const discAmt =
                item.discount_amount !== undefined && item.discount_amount !== null && item.discount_amount !== ""
                    ? Math.max(0, parseFloat(item.discount_amount) || 0)
                    : (qty * price * discPct) / 100;
            const lineAmount = Math.max(0, qty * price - discAmt);
            subTotal += lineAmount;

            return {
                ...item,
                quantity: qty,
                price,
                original_price: item.original_price !== undefined ? parseFloat(item.original_price) : null,
                discount_percentage: discPct,
                discount_amount: discAmt,
                total: lineAmount,
            };
        });

    const invoiceType = bodyData.invoice_type || "Tax Invoice";
    const includeVat = bodyData.include_vat !== undefined ? Boolean(Number(bodyData.include_vat) || bodyData.include_vat === true) : true;
    const isNonTax = invoiceType === "Non-Tax Invoice";
    const vatRate = isNonTax ? 0 : 0.18;
    const vatAmount = isNonTax ? 0 : Math.round(subTotal * vatRate * 100) / 100;
    const netTotal = subTotal + vatAmount;

    const discountPct = Math.max(0, parseFloat(bodyData.discount_percentage) || 0);
    const discountAmtInput = Math.max(0, parseFloat(bodyData.discount_amount) || 0);
    const globalDiscount =
        discountAmtInput > 0
            ? discountAmtInput
            : Number(((netTotal * discountPct) / 100).toFixed(2));
    const discountedNetTotal = Math.max(0, netTotal - globalDiscount);

    let totalTaxesAmount = 0;
    const appliedTaxes = (!isNonTax && Array.isArray(bodyData.applied_taxes) ? bodyData.applied_taxes : []).map((tax) => {
        const rate = parseFloat(tax.tax_rate) || 0;
        const taxAmount = Number(((discountedNetTotal * rate) / 100).toFixed(2));
        totalTaxesAmount += taxAmount;
        return {
            ...tax,
            tax_rate: rate,
            calculated_amount: taxAmount,
        };
    });

    const grandTotal =
        bodyData.grand_total !== undefined && bodyData.grand_total !== null
            ? parseFloat(bodyData.grand_total)
            : Number((discountedNetTotal + totalTaxesAmount).toFixed(2));

    return {
        normalizedItems,
        invoiceType,
        includeVat,
        subTotal: Number(subTotal.toFixed(2)),
        vatAmount,
        netTotal: Number(discountedNetTotal.toFixed(2)),
        discountPct,
        discountAmtInput,
        globalDiscount,
        appliedTaxes,
        grandTotal,
    };
}

async function resolveAgentFilter(req, alias = "p") {
    let agentId = req.user?.agent_id || req.query.agent_id;
    let isAgent = req.user?.role?.toLowerCase() === "agent" || Boolean(agentId);

    if (!isAgent && req.user?.id) {
        const [agtRows] = await db.query(
            "SELECT id FROM agents WHERE user_id = ? AND deleted_at IS NULL LIMIT 1",
            [req.user.id]
        );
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
                ${alias}.created_by = ?
                OR ${alias}.created_by = (SELECT user_id FROM agents WHERE id = ?)
                OR (${alias}.salesman_code IS NOT NULL AND ${alias}.salesman_code COLLATE utf8mb4_unicode_ci = (SELECT agent_code COLLATE utf8mb4_unicode_ci FROM agents WHERE id = ? OR user_id = ? LIMIT 1))
                OR (${alias}.salesman_code IS NOT NULL AND ${alias}.salesman_code COLLATE utf8mb4_unicode_ci = CONCAT('SM-', ?) COLLATE utf8mb4_unicode_ci)
            )
        `;
        params.push(targetUserId, targetAgentId, targetAgentId, targetUserId, targetUserId);
    } else if (req.query.created_by) {
        agentFilter = ` AND ${alias}.created_by = ?`;
        params.push(req.query.created_by);
    }

    return { agentFilter, params };
}

const ProformaInvoiceController = {
    ...baseController,

    list: async (req, res) => {
        try {
            const { agentFilter, params } = await resolveAgentFilter(req, "p");

            const [rows] = await db.query(
                `
                SELECT p.*,
                       COALESCE(NULLIF(p.customer_name, ''), c.customer_name) AS customer_name,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') AS created_by_name,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') AS creator_name
                FROM proforma_invoices p
                LEFT JOIN customers c ON p.customer_id = c.id
                LEFT JOIN users u ON p.created_by = u.id
                WHERE p.deleted_at IS NULL
                ${agentFilter}
                ORDER BY p.id DESC
                `,
                params
            );
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET PROFORMA INVOICES ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const [rows] = await db.query(
                `
                SELECT p.*,
                       COALESCE(NULLIF(p.customer_name, ''), c.customer_name) AS customer_name,
                       COALESCE(p.purchaser_tin, c.tin_number) AS customer_tin,
                       CONCAT(COALESCE(c.customer_address_line1, ''), IF(c.customer_address_line2 IS NOT NULL AND c.customer_address_line2 != '', CONCAT(', ', c.customer_address_line2), '')) AS customer_address,
                       COALESCE(c.customer_email, c.email) AS customer_email,
                       COALESCE(c.customer_mobile_number, c.customer_fixed_phone_number) AS customer_tel,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') AS creator_name,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') AS created_by_name
                FROM proforma_invoices p
                LEFT JOIN customers c ON p.customer_id = c.id
                LEFT JOIN users u ON p.created_by = u.id
                WHERE p.id = ? AND p.deleted_at IS NULL
                `,
                [id]
            );

            if (rows.length === 0) {
                return res.status(404).json({ ok: false, message: "Proforma Invoice not found" });
            }
            const proforma = rows[0];

            const [items] = await db.query(
                `
                SELECT pi.*, s.stock_number, s.low_selling_price
                FROM proforma_invoice_items pi
                LEFT JOIN stock_items s ON pi.item_id = s.id
                WHERE pi.proforma_invoice_id = ?
                `,
                [id]
            );

            const [applied_taxes] = await db.query(
                "SELECT * FROM proforma_invoice_applied_taxes WHERE proforma_invoice_id = ?",
                [id]
            );

            res.json({
                ...proforma,
                items,
                applied_taxes,
            });
        } catch (err) {
            console.error("GET PROFORMA INVOICE BY ID ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    create: async (req, res) => {
        const connection = await db.getConnection();
        try {
            const { items, ...bodyData } = req.body;

            if (
                (bodyData.discount_percentage !== undefined && parseFloat(bodyData.discount_percentage) < 0) ||
                (bodyData.discount_amount !== undefined && parseFloat(bodyData.discount_amount) < 0) ||
                (bodyData.discount !== undefined && parseFloat(bodyData.discount) < 0)
            ) {
                return res.status(400).json({ ok: false, message: "Discount value must be a positive value" });
            }

            if (Array.isArray(items)) {
                for (const item of items) {
                    if (
                        (item.discount_percentage !== undefined && parseFloat(item.discount_percentage) < 0) ||
                        (item.discount_amount !== undefined && parseFloat(item.discount_amount) < 0)
                    ) {
                        return res.status(400).json({ ok: false, message: "Item discount value must be a positive value" });
                    }
                }
            }

            const customerId = parseInt(bodyData.customer_id, 10) || null;
            let customerName = bodyData.customer_name ? String(bodyData.customer_name).trim() : null;
            let purchaserTin = bodyData.purchaser_tin ? String(bodyData.purchaser_tin).trim() : null;

            if (customerId) {
                const customer = await CustomerModel.findById(customerId);
                if (customer) {
                    if (!customerName) customerName = customer.customer_name || null;
                    if (!purchaserTin) purchaserTin = customer.tin_number || customer.customer_vat_number || null;
                }
            }

            if (!customerId && !customerName) {
                return res.status(400).json({ ok: false, message: "Customer is required" });
            }

            const proformaDate = bodyData.proforma_date || new Date().toISOString().slice(0, 10);
            const validUntil = bodyData.valid_until || null;
            const dateOfDelivery = bodyData.date_of_delivery || null;

            const calc = calculateProformaTotals(bodyData, items);
            if (calc.normalizedItems.length === 0) {
                return res.status(400).json({ ok: false, message: "At least one item is required" });
            }

            await connection.beginTransaction();

            // Sequential number: PI-000001 (or user-provided if unique)
            let proformaNumber = bodyData.proforma_number ? String(bodyData.proforma_number).trim() : "";
            if (!proformaNumber) {
                const [lastRows] = await connection.query(
                    "SELECT proforma_number FROM proforma_invoices WHERE proforma_number LIKE 'PI-%' ORDER BY id DESC LIMIT 1 FOR UPDATE"
                );
                let nextSeq = 1;
                if (lastRows.length > 0 && lastRows[0].proforma_number) {
                    const numPart = parseInt(String(lastRows[0].proforma_number).replace(/^PI-/, ""), 10);
                    if (!isNaN(numPart)) nextSeq = numPart + 1;
                }
                while (true) {
                    const candidate = `PI-${String(nextSeq).padStart(6, "0")}`;
                    const [dup] = await connection.query(
                        "SELECT id FROM proforma_invoices WHERE proforma_number = ? LIMIT 1",
                        [candidate]
                    );
                    if (dup.length === 0) {
                        proformaNumber = candidate;
                        break;
                    }
                    nextSeq++;
                }
            } else {
                const [dup] = await connection.query(
                    "SELECT id FROM proforma_invoices WHERE proforma_number = ? LIMIT 1",
                    [proformaNumber]
                );
                if (dup.length > 0) {
                    await connection.rollback();
                    return res.status(400).json({ ok: false, message: `Proforma number '${proformaNumber}' already exists.` });
                }
            }

            let salesCode = bodyData.sales_code ? String(bodyData.sales_code).trim().slice(0, 50) : null;
            let salesmanCode = bodyData.salesman_code ? String(bodyData.salesman_code).trim().slice(0, 50) : null;
            const selectedEmployeeId = bodyData.employee_id ? parseInt(bodyData.employee_id, 10) || null : null;
            if (selectedEmployeeId) {
                const [empRows] = await connection.query(
                    "SELECT id, employee_reg_no, employee_fullname, employee_name_with_initial FROM employees WHERE id = ? LIMIT 1",
                    [selectedEmployeeId]
                );
                if (empRows.length > 0) {
                    const emp = empRows[0];
                    salesCode = (emp.employee_reg_no && String(emp.employee_reg_no).trim())
                        ? String(emp.employee_reg_no).trim().slice(0, 50)
                        : `EMP-${emp.id}`;
                    const resolvedName = (emp.employee_fullname && String(emp.employee_fullname).trim())
                        || (emp.employee_name_with_initial && String(emp.employee_name_with_initial).trim())
                        || "";
                    salesmanCode = resolvedName ? resolvedName.slice(0, 50) : salesmanCode;
                }
            }
            const supplierTin = bodyData.supplier_tin || companyConfig.companyTIN || null;
            const amountInWords = numberToWords(calc.grandTotal);
            const allowedStatuses = new Set(["Draft", "Sent", "Cancelled"]);
            const status = allowedStatuses.has(bodyData.status) ? bodyData.status : "Draft";

            const [insertRes] = await connection.query(
                `INSERT INTO proforma_invoices (
                    proforma_number, proforma_date, valid_until,
                    customer_id, customer_name, purchaser_tin, supplier_tin,
                    ref_number, po_number, payment_mode, payment_terms,
                    place_of_supply, date_of_delivery, invoice_type, include_vat, vat_rate,
                    sub_total, vat_amount, net_total, discount_percentage, discount_amount, discount,
                    grand_total, amount_in_words, sales_code, salesman_code,
                    additional_info, remarks, status, created_by
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    proformaNumber,
                    proformaDate,
                    validUntil,
                    customerId,
                    customerName,
                    purchaserTin,
                    supplierTin,
                    bodyData.ref_number || null,
                    bodyData.po_number || null,
                    bodyData.payment_mode || null,
                    bodyData.payment_terms || null,
                    bodyData.place_of_supply || null,
                    dateOfDelivery,
                    calc.invoiceType,
                    calc.includeVat ? 1 : 0,
                    calc.invoiceType === "Non-Tax Invoice" ? 0 : 18.0,
                    calc.subTotal,
                    calc.vatAmount,
                    calc.netTotal,
                    calc.discountPct,
                    calc.discountAmtInput,
                    calc.globalDiscount,
                    calc.grandTotal,
                    amountInWords,
                    salesCode,
                    salesmanCode,
                    bodyData.additional_info || null,
                    bodyData.remarks || null,
                    status,
                    req.user?.id || null,
                ]
            );

            const proformaId = insertRes.insertId;

            for (const item of calc.normalizedItems) {
                await connection.query(
                    `INSERT INTO proforma_invoice_items (
                        proforma_invoice_id, item_id, item_name, stock_number,
                        quantity, uom, price, original_price,
                        discount_percentage, discount_amount, total,
                        warehouse_id, warehouse_name, location_code
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        proformaId,
                        item.item_id,
                        item.item_name || "",
                        item.stock_number || null,
                        item.quantity,
                        item.uom || null,
                        item.price,
                        item.original_price,
                        item.discount_percentage,
                        item.discount_amount,
                        item.total,
                        item.warehouse_id || null,
                        item.warehouse_name || null,
                        item.location_code || null,
                    ]
                );
            }

            for (const tax of calc.appliedTaxes) {
                await connection.query(
                    `INSERT INTO proforma_invoice_applied_taxes (
                        proforma_invoice_id, tax_id, tax_name, tax_rate, tax_amount
                    ) VALUES (?, ?, ?, ?, ?)`,
                    [proformaId, tax.tax_id || tax.id, tax.tax_name, tax.tax_rate, tax.calculated_amount]
                );
            }

            await connection.commit();
            res.status(201).json({
                ok: true,
                id: proformaId,
                proforma_number: proformaNumber,
                message: "Proforma Invoice created successfully",
            });
        } catch (err) {
            await connection.rollback();
            console.error("CREATE PROFORMA INVOICE ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    update: async (req, res) => {
        const connection = await db.getConnection();
        try {
            const { id } = req.params;
            const { items, ...bodyData } = req.body;

            const [existingRows] = await connection.query(
                "SELECT * FROM proforma_invoices WHERE id = ? AND deleted_at IS NULL",
                [id]
            );
            if (existingRows.length === 0) {
                return res.status(404).json({ ok: false, message: "Proforma Invoice not found" });
            }
            const existing = existingRows[0];
            if (existing.status === "Converted") {
                return res.status(400).json({ ok: false, message: "Converted Proforma Invoice cannot be edited." });
            }

            const customerId = parseInt(bodyData.customer_id, 10) || null;
            let customerName = bodyData.customer_name ? String(bodyData.customer_name).trim() : null;
            let purchaserTin = bodyData.purchaser_tin ? String(bodyData.purchaser_tin).trim() : null;

            if (customerId) {
                const customer = await CustomerModel.findById(customerId);
                if (customer) {
                    if (!customerName) customerName = customer.customer_name || null;
                    if (!purchaserTin) purchaserTin = customer.tin_number || customer.customer_vat_number || null;
                }
            }

            const calc = calculateProformaTotals(bodyData, items);
            if (calc.normalizedItems.length === 0) {
                return res.status(400).json({ ok: false, message: "At least one item is required" });
            }

            const allowedStatuses = new Set(["Draft", "Sent", "Cancelled"]);
            const nextStatus = allowedStatuses.has(bodyData.status) ? bodyData.status : existing.status;

            let salesCode = bodyData.sales_code !== undefined ? (bodyData.sales_code ? String(bodyData.sales_code).trim().slice(0, 50) : null) : existing.sales_code;
            let salesmanCode = bodyData.salesman_code !== undefined ? (bodyData.salesman_code ? String(bodyData.salesman_code).trim().slice(0, 50) : null) : existing.salesman_code;
            const selectedEmployeeId = bodyData.employee_id ? parseInt(bodyData.employee_id, 10) || null : null;
            if (selectedEmployeeId) {
                const [empRows] = await connection.query(
                    "SELECT id, employee_reg_no, employee_fullname, employee_name_with_initial FROM employees WHERE id = ? LIMIT 1",
                    [selectedEmployeeId]
                );
                if (empRows.length > 0) {
                    const emp = empRows[0];
                    salesCode = (emp.employee_reg_no && String(emp.employee_reg_no).trim())
                        ? String(emp.employee_reg_no).trim().slice(0, 50)
                        : `EMP-${emp.id}`;
                    const resolvedName = (emp.employee_fullname && String(emp.employee_fullname).trim())
                        || (emp.employee_name_with_initial && String(emp.employee_name_with_initial).trim())
                        || "";
                    salesmanCode = resolvedName ? resolvedName.slice(0, 50) : salesmanCode;
                }
            }

            await connection.beginTransaction();

            await connection.query(
                `UPDATE proforma_invoices SET
                    proforma_date = ?, valid_until = ?,
                    customer_id = ?, customer_name = ?, purchaser_tin = ?, supplier_tin = ?,
                    ref_number = ?, po_number = ?, payment_mode = ?, payment_terms = ?,
                    place_of_supply = ?, date_of_delivery = ?, invoice_type = ?, include_vat = ?, vat_rate = ?,
                    sub_total = ?, vat_amount = ?, net_total = ?, discount_percentage = ?, discount_amount = ?, discount = ?,
                    grand_total = ?, amount_in_words = ?, sales_code = ?, salesman_code = ?,
                    additional_info = ?, remarks = ?, status = ?, updated_by = ?
                 WHERE id = ?`,
                [
                    bodyData.proforma_date || existing.proforma_date,
                    bodyData.valid_until || null,
                    customerId,
                    customerName,
                    purchaserTin,
                    bodyData.supplier_tin || existing.supplier_tin || companyConfig.companyTIN || null,
                    bodyData.ref_number || null,
                    bodyData.po_number || null,
                    bodyData.payment_mode || null,
                    bodyData.payment_terms || null,
                    bodyData.place_of_supply || null,
                    bodyData.date_of_delivery || null,
                    calc.invoiceType,
                    calc.includeVat ? 1 : 0,
                    calc.invoiceType === "Non-Tax Invoice" ? 0 : 18.0,
                    calc.subTotal,
                    calc.vatAmount,
                    calc.netTotal,
                    calc.discountPct,
                    calc.discountAmtInput,
                    calc.globalDiscount,
                    calc.grandTotal,
                    numberToWords(calc.grandTotal),
                    salesCode,
                    salesmanCode,
                    bodyData.additional_info || null,
                    bodyData.remarks || null,
                    nextStatus,
                    req.user?.id || null,
                    id,
                ]
            );

            await connection.query("DELETE FROM proforma_invoice_items WHERE proforma_invoice_id = ?", [id]);
            for (const item of calc.normalizedItems) {
                await connection.query(
                    `INSERT INTO proforma_invoice_items (
                        proforma_invoice_id, item_id, item_name, stock_number,
                        quantity, uom, price, original_price,
                        discount_percentage, discount_amount, total,
                        warehouse_id, warehouse_name, location_code
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        id,
                        item.item_id,
                        item.item_name || "",
                        item.stock_number || null,
                        item.quantity,
                        item.uom || null,
                        item.price,
                        item.original_price,
                        item.discount_percentage,
                        item.discount_amount,
                        item.total,
                        item.warehouse_id || null,
                        item.warehouse_name || null,
                        item.location_code || null,
                    ]
                );
            }

            await connection.query("DELETE FROM proforma_invoice_applied_taxes WHERE proforma_invoice_id = ?", [id]);
            for (const tax of calc.appliedTaxes) {
                await connection.query(
                    `INSERT INTO proforma_invoice_applied_taxes (
                        proforma_invoice_id, tax_id, tax_name, tax_rate, tax_amount
                    ) VALUES (?, ?, ?, ?, ?)`,
                    [id, tax.tax_id || tax.id, tax.tax_name, tax.tax_rate, tax.calculated_amount]
                );
            }

            await connection.commit();
            res.json({ ok: true, id, message: "Proforma Invoice updated successfully" });
        } catch (err) {
            await connection.rollback();
            console.error("UPDATE PROFORMA INVOICE ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    remove: async (req, res) => {
        try {
            const { id } = req.params;
            const [rows] = await db.query(
                "SELECT id, status FROM proforma_invoices WHERE id = ? AND deleted_at IS NULL",
                [id]
            );
            if (rows.length === 0) {
                return res.status(404).json({ ok: false, message: "Proforma Invoice not found" });
            }
            if (rows[0].status === "Converted") {
                return res.status(400).json({ ok: false, message: "Cannot delete a Proforma Invoice that has been converted to an Invoice." });
            }

            await db.query(
                "UPDATE proforma_invoices SET deleted_at = NOW(), is_active = 0, deleted_by = ? WHERE id = ?",
                [req.user?.id || null, id]
            );
            res.json({ ok: true, message: "Proforma Invoice deleted successfully" });
        } catch (err) {
            console.error("DELETE PROFORMA INVOICE ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    sendEmailTrigger: async (req, res) => {
        try {
            const { id } = req.params;
            const { pdfBase64 } = req.body;

            const [rows] = await db.query(
                "SELECT * FROM proforma_invoices WHERE id = ? AND deleted_at IS NULL",
                [id]
            );
            if (rows.length === 0) {
                return res.status(404).json({ ok: false, message: "Proforma Invoice not found" });
            }
            const proforma = rows[0];
            if (!proforma.customer_id) {
                return res.status(400).json({ ok: false, message: "Proforma Invoice has no linked registered customer with email" });
            }

            const customer = await CustomerModel.findById(proforma.customer_id);
            const toEmail = customer?.email || customer?.customer_email;
            if (!customer || !toEmail) {
                return res.status(400).json({ ok: false, message: `Customer has no email address configured.` });
            }

            const [items] = await db.query(
                "SELECT * FROM proforma_invoice_items WHERE proforma_invoice_id = ?",
                [id]
            );

            const attachments = [];
            if (pdfBase64) {
                const base64Data = pdfBase64.split(",").pop();
                attachments.push({
                    filename: `ProformaInvoice_${proforma.proforma_number}.pdf`,
                    content: Buffer.from(base64Data, "base64"),
                    contentType: "application/pdf",
                });
            }

            const isTax = proforma.invoice_type !== "Non-Tax Invoice";
            const htmlContent = `
                <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; border: 1px solid #ccc; padding: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                        <div>
                            <h2 style="margin: 0;">${companyConfig.companyName}</h2>
                            <p style="margin: 5px 0;">${companyConfig.companyAddress}</p>
                            <p style="margin: 5px 0;">Tel: ${companyConfig.companyPhone}</p>
                        </div>
                        <div style="text-align: right;">
                            <h1 style="margin: 0; color: #1d4ed8;">PROFORMA INVOICE</h1>
                            <p style="margin: 5px 0;"><strong>Proforma No:</strong> ${proforma.proforma_number}</p>
                            <p style="margin: 5px 0;"><strong>Date:</strong> ${String(proforma.proforma_date).slice(0, 10)}</p>
                            ${proforma.valid_until ? `<p style="margin: 5px 0;"><strong>Valid Until:</strong> ${String(proforma.valid_until).slice(0, 10)}</p>` : ""}
                        </div>
                    </div>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <p><strong>Prepared For:</strong> ${customer.customer_name || proforma.customer_name || "Valued Customer"}</p>
                    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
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
                            ${items.map((item) => `
                                <tr>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.item_name}</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.uom || "-"}</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${Number(item.quantity || 0)}</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${Number(item.price || 0).toFixed(2)}</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">${Number(item.total || 0).toFixed(2)}</td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                    <div style="text-align: right;">
                        <p style="margin: 5px 0;">Subtotal (Excl. VAT): ${Number(proforma.sub_total || 0).toFixed(2)}</p>
                        ${isTax ? `<p style="margin: 5px 0;">VAT (18%): ${Number(proforma.vat_amount || 0).toFixed(2)}</p>` : ""}
                        <h3 style="margin: 10px 0 5px 0;">Total: ${Number(proforma.grand_total || 0).toFixed(2)}</h3>
                        <p style="margin: 0; font-style: italic; font-size: 0.9em; color: #555;">${proforma.amount_in_words || ""}</p>
                    </div>
                </div>
            `;

            const result = await MailService.sendEmail({
                to: toEmail,
                subject: `Proforma Invoice #${proforma.proforma_number} From ${companyConfig.companyName}`,
                html: htmlContent,
                attachments,
            });

            if (result && result.success) {
                if (proforma.status === "Draft") {
                    await db.query("UPDATE proforma_invoices SET status = 'Sent' WHERE id = ?", [id]);
                }
                res.json({ ok: true, success: true, message: "Proforma Invoice emailed successfully" });
            } else {
                throw new Error(result?.error || `Failed to send email to ${toEmail}`);
            }
        } catch (err) {
            console.error("SEND PROFORMA EMAIL ERROR:", err);
            res.status(500).json({ ok: false, message: err.message });
        }
    },
};

module.exports = ProformaInvoiceController;
