const { makeBaseController } = require("../../master/_shared/base.controller");
const InvoiceModel = require("./invoice.model");
const InvoiceItemsModel = require("./invoice_items.model");
const InvoiceAppliedTaxesModel = require("./invoice_applied_taxes.model");
const CustomerModel = require("../../master/customer/customer.model");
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
            const [rows] = await db.query(`
                SELECT i.*, 
                       c.customer_name, 
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') as created_by_name,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') as creator_name
                FROM invoice i
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN users u ON i.created_by = u.id
                ORDER BY i.id DESC
            `);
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

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const invoice = await InvoiceModel.findById(id);
            if (!invoice) return res.status(404).json({ ok: false, message: "Invoice not found" });

            const items = await InvoiceItemsModel.findWhere({ invoice_id: id });
            invoice.items = items;

            if (invoice.customer_id) {
                const customer = await CustomerModel.findById(invoice.customer_id);
                if (customer) invoice.customer_name = customer.customer_name;
            }

            res.json({ ok: true, data: invoice });
        } catch (err) {
            console.error("GET INVOICE BY ID ERROR:", err);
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
                customer_id: bodyData.customer_id,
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
                if (!customer.tin_number && !bodyData.purchaser_tin) {
                    console.warn(`Customer '${customer.customer_name}' does not have a TIN Number. Proceeding to create Tax Invoice without it.`);
                }
                invoiceData.purchaser_tin = bodyData.purchaser_tin || customer.tin_number || null;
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
                // Format: YYMMM_QQQQ_XXXX (e.g. 26AUG_JSBZ_1)
                // YY = Year (2 digits), MMM = Month (3 letters uppercase), QQQQ = Department / Org Code, XXXX = Sequential number
                // All invoice types (Tax, Non-Tax, Agent) share ONE unified continuous sequence without type differentiator prefixes (TX_, NT_, AG_).
                const dateObj = new Date(invoiceData.invoice_date);
                const yearShort = dateObj.getFullYear().toString().slice(-2);
                const monthStr = dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase();
                const prefixDate = `${yearShort}${monthStr}`;
                const orgCode = companyConfig.organizationCode || "JSBZ";

                // Sequence Search: Query all invoices for this period and org code (including legacy prefixed ones) to determine the next sequential number
                const [allInvoices] = await connection.query(
                    "SELECT invoice_number FROM invoice WHERE invoice_number LIKE ? OR invoice_number LIKE ? OR invoice_number LIKE ? OR invoice_number LIKE ? FOR UPDATE",
                    [
                        `${prefixDate}_${orgCode}_%`,
                        `TX_${prefixDate}_${orgCode}_%`,
                        `NT_${prefixDate}_${orgCode}_%`,
                        `AG_${prefixDate}_${orgCode}_%`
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

                const newInvoiceNumber = `${prefixDate}_${orgCode}_${nextSeq}`;
                invoiceData.invoice_number = newInvoiceNumber;

                console.log("GENERATED INVOICE NUMBER (IRD Compliant):", newInvoiceNumber);

                // Remove temporary fields
                delete invoiceData.bill_type_id;
                delete invoiceData.special_discount;
                delete invoiceData.special_discount_reason;

                // 1. Create Invoice Header
                const [result] = await connection.query(
                    "INSERT INTO invoice (invoice_number, customer_id, invoice_date, do_id, dispatch_note_id, sub_total, vat_amount, grand_total, amount_in_words, invoice_type, purchaser_tin, supplier_tin, payment_mode, place_of_supply, date_of_delivery, sales_code, salesman_code, discount_percentage, discount_amount, discount, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [
                        invoiceData.invoice_number,
                        invoiceData.customer_id,
                        invoiceData.invoice_date,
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
                        invoiceData.sales_code || bodyData.sales_code || null,
                        invoiceData.salesman_code || null,
                        Math.max(0, parseFloat(bodyData.discount_percentage) || 0),
                        Math.max(0, parseFloat(bodyData.discount_amount) || 0),
                        Math.max(0, parseFloat(bodyData.discount) || 0),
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
                        await connection.query(
                            "INSERT INTO invoice_items (invoice_id, item_id, item_name, quantity, uom, price, discount_percentage, discount_amount, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            [invoiceId, item.item_id, item.item_name, item.quantity, item.uom, item.price, itemDiscPct, itemDiscAmt, item.total]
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
                            [invoiceId, tax.id, tax.tax_name, tax.tax_rate, tax.calculated_amount]
                        );
                    }
                }

                await connection.commit();

                res.status(201).json({
                    success: true,
                    message: "Invoice created successfully",
                    id: invoiceId,
                    invoice_number: invoiceData.invoice_number,
                    amount_in_words: invoiceData.amount_in_words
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
            delete cleanedInvoiceData.customer_name;
            delete cleanedInvoiceData.customer_tin;
            delete cleanedInvoiceData.customer_address;
            delete cleanedInvoiceData.customer_email;
            delete cleanedInvoiceData.customer_tel;
            delete cleanedInvoiceData.user_id_time;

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
                    await connection.query(
                        "INSERT INTO invoice_items (invoice_id, item_id, item_name, quantity, uom, price, discount_percentage, discount_amount, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        [id, item.item_id, item.item_name, item.quantity, item.uom, item.price, itemDiscPct, itemDiscAmt, item.total]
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
            res.json({ success: true, message: "Invoice Posted Successfully", status: 2 });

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
                SELECT i.*, c.customer_name, COALESCE(i.purchaser_tin, c.tin_number) as customer_tin,
                       CONCAT(c.customer_address_line1, ', ', IFNULL(c.customer_address_line2, '')) as customer_address, 
                       COALESCE(c.customer_email, c.email) as customer_email, 
                       c.customer_mobile_number as customer_tel,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') as creator_name,
                       COALESCE(NULLIF(u.name, ''), NULLIF(u.email, ''), 'System') as created_by_name
                FROM invoice i
                LEFT JOIN customers c ON i.customer_id = c.id
                LEFT JOIN users u ON i.created_by = u.id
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

            res.json({
                ...invoice,
                items,
                applied_taxes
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
            const [invoices] = await db.query("SELECT * FROM invoice WHERE id = ?", [id]);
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
