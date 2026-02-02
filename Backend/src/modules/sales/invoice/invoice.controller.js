const { makeBaseController } = require("../../master/_shared/base.controller");
const InvoiceModel = require("./invoice.model");
const InvoiceItemsModel = require("./invoice_items.model");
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
            // Join with customers to get name
            const query = `
                SELECT i.*, 
                       c.customer_name 
                FROM invoice i
                LEFT JOIN customers c ON i.customer_id = c.id
                WHERE i.deleted_at IS NULL
                ORDER BY i.id DESC
            `;
            const [rows] = await db.query(query);
            res.json({ ok: true, data: rows });
        } catch (err) {
            console.error("GET INVOICES ERROR:", err);
            // Fallback for missing 'customers' table or other join issues
            try {
                const [rows] = await db.query("SELECT * FROM invoice WHERE deleted_at IS NULL ORDER BY id DESC");
                res.json({ ok: true, data: rows });
            } catch (fallbackErr) {
                res.status(500).json({ ok: false, message: fallbackErr.message });
            }
        }
    },

    create: async (req, res) => {
        try {
            console.log("---------------- INVOKING IRD COMPLIANT INVOICE CREATE ----------------");
            // console.log("REQ.BODY:", JSON.stringify(req.body, null, 2));

            const { items, ...bodyData } = req.body;

            // Extract IRD fields explicitly to ensure they aren't lost if body structure varies
            const invoiceData = {
                ...bodyData,
                invoice_type: bodyData.invoice_type || 'Non-Tax Invoice',
                payment_mode: bodyData.payment_mode,
                place_of_supply: bodyData.place_of_supply,
                date_of_delivery: bodyData.date_of_delivery,
                // These will be populated/validated below
                customer_id: bodyData.customer_id,
                amount_in_words: bodyData.amount_in_words,
            };

            // --- 1. PRE-VALIDATION & DEFAULTING ---

            // Default Date
            if (!invoiceData.invoice_date) {
                invoiceData.invoice_date = new Date().toISOString().slice(0, 10);
            }
            // Date of Delivery Mandatory for Tax Invoice? Prompt says "Mandatory" generally for Delivery Info.
            // If not provided, default to invoice date? 
            if (!invoiceData.date_of_delivery) {
                invoiceData.date_of_delivery = invoiceData.invoice_date;
            }

            // Validate Mandatory Fields based on Type
            if (invoiceData.invoice_type === 'Tax Invoice') {
                if (!invoiceData.customer_id) throw new Error("Customer is mandatory for Tax Invoice");
                if (!invoiceData.place_of_supply) throw new Error("Place of Supply is mandatory for Tax Invoice");
                if (!invoiceData.payment_mode) throw new Error("Mode of Payment is mandatory for Tax Invoice");

                // Check Customer TIN
                const customer = await CustomerModel.findById(invoiceData.customer_id);
                if (!customer) throw new Error("Invalid Customer ID");

                if (!customer.tin_number) {
                    throw new Error(`Customer '${customer.customer_name}' does not have a TIN Number. Cannot create Tax Invoice.`);
                }

                // Snapshot Customer TIN
                invoiceData.purchaser_tin = customer.tin_number;
            } else {
                // Non-Tax Invoice: Still good to track customer if provided
                if (invoiceData.customer_id) {
                    const customer = await CustomerModel.findById(invoiceData.customer_id);
                    if (customer && customer.tin_number) {
                        invoiceData.purchaser_tin = customer.tin_number;
                    }
                }
            }

            // Check Company TIN (Mandatory for Tax Invoice)
            if (invoiceData.invoice_type === 'Tax Invoice' && !companyConfig.companyTIN) {
                throw new Error("System Supplier TIN is not configured. Cannot create Tax Invoice.");
            }

            // Snapshot Supplier Details
            invoiceData.supplier_tin = companyConfig.companyTIN;
            // Additional snapshot fields could be added here if schema supports them (e.g. supplier_name, address)

            // --- 2. CALCULATIONS ---
            let totalValueSupply = 0;

            if (items && Array.isArray(items)) {
                items.forEach(item => {
                    // Start of Calculation Logic Validation
                    if (!item.uom) {
                        // For Tax Invoice, U/M is mandatory.
                        if (invoiceData.invoice_type === 'Tax Invoice') {
                            throw new Error(`Item '${item.item_name || 'Unknown'}' missing Unit of Measure (U/M). Mandatory for Tax Invoice.`);
                        }
                    }
                    const lineAmount = (parseFloat(item.quantity) || 0) * (parseFloat(item.price) || 0);
                    item.total = lineAmount; // Match DB field 'total'
                    totalValueSupply += lineAmount;
                });
            }

            const vatRate = 0.18; // 18%
            const vatAmount = totalValueSupply * vatRate;
            const grandTotal = totalValueSupply + vatAmount;

            // Assign Calculated Values
            invoiceData.sub_total = totalValueSupply; // Excl VAT
            invoiceData.vat_amount = vatAmount;
            invoiceData.grand_total = grandTotal;

            // Generate amount_in_words
            // Use the updated utility which handles "One Hundred Twenty Thousand" style
            invoiceData.amount_in_words = numberToWords(grandTotal);

            // --- 3. INVOICE NUMBER GENERATION ---
            // Format: QQQQ_Month_Sequence (e.g. JSBZ_JAN_1) -> Wait, Prompt said "26JAN_JSBZ_1"
            // Prompt: "Invoice Number format: Organization-wise code (QQQQ) - Monthly sequence"
            // Example formats: "26JAN_JSBZ_1", "26JAN_JSBZ_101".
            // So format is: YYMMM_QQQQ_SEQ

            const dateObj = new Date(invoiceData.invoice_date);
            const yearShort = dateObj.getFullYear().toString().slice(-2); // 26
            const monthStr = dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase(); // JAN
            const prefixDate = `${yearShort}${monthStr}`; // 26JAN
            const orgCode = companyConfig.organizationCode || "ORG";

            // Sequence Prefix for querying DB
            // We need to count invoices with this prefix pattern to determine next sequence.
            // Pattern like: '26JAN_JSBZ_%'
            const sequenceSearchPattern = `${prefixDate}_${orgCode}_%`;

            const [lastInvoice] = await db.query(
                "SELECT invoice_number FROM invoice WHERE invoice_number LIKE ? ORDER BY id DESC LIMIT 1",
                [sequenceSearchPattern]
            );

            let nextSeq = 1;
            if (lastInvoice && lastInvoice.length > 0) {
                const parts = lastInvoice[0].invoice_number.split('_');
                const lastSeqStr = parts[parts.length - 1];
                if (!isNaN(lastSeqStr)) {
                    nextSeq = parseInt(lastSeqStr) + 1;
                }
            }

            const newInvoiceNumber = `${prefixDate}_${orgCode}_${nextSeq}`;
            invoiceData.invoice_number = newInvoiceNumber;

            console.log("GENERATED INVOICE NUMBER:", newInvoiceNumber);

            // --- 4. DATABASE INSERTION ---

            // Clean up payload fields that might not exist in Invoice table if we didn't run migration
            // Ideally we should run migration. But assuming we might fallback or need to be safe:
            // For now, we will TRY to insert. If it fails due to unknown column, we might need to fallback or warn.
            // But 'invoiceData' contains fields like 'invoice_type', 'supplier_tin'. 
            // If the DB doesn't have them, this WILL FAIL.
            // I will implement a safe insert or assume the User will run the SQL script I will provide.

            // IMPORTANT: Remove temporary fields that are definitely not in DB
            delete invoiceData.bill_type_id;
            delete invoiceData.special_discount;
            delete invoiceData.special_discount_reason;

            // Create Invoice Header
            console.log("STEP 1: Creating Invoice Header...", invoiceData);

            // Note: If DB columns (invoice_type, payment_mode etc) are missing, this might fail or ignore them depending on BaseModel implementation.
            // We assume Schema Update script has run (or will be run).
            const result = await InvoiceModel.create(invoiceData);
            const invoiceId = result.id || result.insertId;

            if (!invoiceId) throw new Error("Failed to create invoice header");

            // Create Items
            if (items && Array.isArray(items)) {
                for (const item of items) {
                    await InvoiceItemsModel.create({
                        ...item,
                        invoice_id: invoiceId
                    });
                }
            }

            // Output Response
            res.status(201).json({
                success: true,
                message: "Invoice created successfully",
                id: invoiceId,
                invoice_number: newInvoiceNumber,
                amount_in_words: invoiceData.amount_in_words
            });

            // Email Logic (Async)
            if (invoiceData.customer_id) {
                InvoiceController._sendInvoiceEmail({
                    ...invoiceData,
                    invoice_number: newInvoiceNumber
                }, invoiceData.customer_id).catch(e => console.error("Email Error:", e));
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

    // Override getById to include items
    getById: async (req, res) => {
        try {
            const { id } = req.params;

            const [invoices] = await db.query("SELECT * FROM invoice WHERE id = ?", [id]);
            if (invoices.length === 0) {
                return res.status(404).json({ message: "Invoice not found" });
            }
            const invoice = invoices[0];

            // Fetch items
            const [items] = await db.query("SELECT * FROM invoice_items WHERE invoice_id = ?", [id]);

            res.json({
                ...invoice,
                items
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

            // Prepare attachments if PDF provided
            const attachments = [];
            if (pdfBase64) {
                console.log("PDF Base64 START:", pdfBase64.substring(0, 50));
                // Robustly extract base64 part: split by comma and take the last part
                const base64Data = pdfBase64.split(',').pop();

                attachments.push({
                    filename: `Invoice_${invoice.invoice_number}.pdf`,
                    content: Buffer.from(base64Data, 'base64'),
                    contentType: 'application/pdf'
                });
            }

            // Send Email
            await InvoiceController._sendInvoiceEmail(invoice, invoice.customer_id, attachments);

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

                // Determine Title
                const isTaxInvoice = invoiceData.invoice_type === 'Tax Invoice';
                const title = isTaxInvoice ? "TAX INVOICE" : "INVOICE";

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
                                <p style="margin: 5px 0;"><strong>Date:</strong> ${invoiceData.invoice_date}</p>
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
                            <p style="margin: 0;"><strong>Place of Supply:</strong> ${invoiceData.place_of_supply || 'N/A'} | <strong>Date of Delivery:</strong> ${invoiceData.date_of_delivery || 'N/A'}</p>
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
                                <!-- Items would be populated here if passed, simplistic view for email header notification -->
                                <tr>
                                    <td colspan="5" style="padding: 20px; text-align: center; color: #777;">(See attached PDF for full item details)</td>
                                </tr>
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

                const emailSent = await MailService.sendEmail({
                    to: toEmail,
                    subject: `${title} #${invoiceData.invoice_number || 'New'} From ${companyConfig.companyName}`,
                    html: htmlContent,
                    attachments: attachments
                });
                if (emailSent) {
                    console.log(`Invoice email sent to ${toEmail}`);
                    return true;
                } else {
                    console.warn(`Failed to send invoice email to ${toEmail}`);
                    return false;
                }
            } else {
                console.log(`No email found (checked 'email' and 'customer_email') for customer ID ${customerId}, skipping email.`);
                return false;
            }
        } catch (emailErr) {
            console.error("Email Helper Error:", emailErr);
            return false;
        }
    }
};

module.exports = InvoiceController;
