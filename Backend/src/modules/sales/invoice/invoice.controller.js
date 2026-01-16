const { makeBaseController } = require("../../master/_shared/base.controller");
const InvoiceModel = require("./invoice.model");
const InvoiceItemsModel = require("./invoice_items.model");
const CustomerModel = require("../../master/customer/customer.model");
const MailService = require("../../../utils/mail.service");
const db = require("../../../config/db");

const baseController = makeBaseController(InvoiceModel);

const InvoiceController = {
    ...baseController,

    // Override create to handle master-detail insertion
    create: async (req, res) => {
        try {
            console.log("---------------- INVOKING INVOICE CREATE ----------------");
            console.log("REQ.BODY:", JSON.stringify(req.body, null, 2));

            const { items, ...invoiceData } = req.body;

            // 1. Create Invoice Header
            console.log("STEP 1: Creating Invoice Header...");

            // Remove fields not in DB schema
            delete invoiceData.bill_type_id;

            const result = await InvoiceModel.create(invoiceData);
            console.log("STEP 1 RESULT:", result);

            // Handle different return types from BaseModel/mysql2
            // If BaseModel.create returns the full object (JSON fallback or after fetch), it has 'id'
            // If it returns result object from mysql2, it might have 'insertId'
            const invoiceId = result.id || result.insertId;
            console.log("RESOLVED INVOICE ID:", invoiceId);

            if (!invoiceId) {
                console.error("CRITICAL: Failed to resolve invoice ID from result:", result);
                throw new Error("Failed to create invoice header");
            }
            console.log("Invoice created with ID:", invoiceId);

            // 2. Create Invoice Items
            if (items && Array.isArray(items) && items.length > 0) {
                console.log(`STEP 2: Creating ${items.length} Invoice Items...`);
                for (const [index, item] of items.entries()) {
                    console.log(`Processing item ${index + 1}:`, item);
                    try {
                        await InvoiceItemsModel.create({
                            ...item,
                            invoice_id: invoiceId
                        });
                    } catch (itemErr) {
                        console.error(`ERROR creating item ${index + 1}:`, itemErr);
                        throw itemErr;
                    }
                }
                console.log("STEP 2: Items created.");
            } else {
                console.log("STEP 2: No items to create.");
            }

            // 3. Send Email to Customer
            if (invoiceData.customer_id) {
                // Use helper to send email non-blocking
                InvoiceController._sendInvoiceEmail({
                    invoice_number: result.invoice_number || invoiceData.invoice_number,
                    grand_total: invoiceData.grand_total || invoiceData.total_amount
                }, invoiceData.customer_id).catch(err => console.error("Async Email Error:", err));
            }

            console.log("SENDING SUCCESS RESPONSE 201");
            res.status(201).json({
                success: true,
                message: "Invoice created successfully",
                id: invoiceId,
                invoice_number: result.invoice_number || invoiceData.invoice_number
            });

        } catch (err) {
            console.error("---------------- CREATE INVOICE CRASH/ERROR ----------------");
            console.error(err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
                code: err?.code,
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

            res.json({ ...invoice, items });

        } catch (err) {
            console.error("GET INVOICE ERROR:", err);
            res.status(500).json({
                ok: false,
                message: err?.message || "Internal server error",
                code: err?.code,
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
            console.log("Fetched Customer:", customer);

            const toEmail = customer.email || customer.customer_email;

            if (customer && toEmail) {
                console.log("Sending email to:", toEmail);
                const emailSent = await MailService.sendEmail({
                    to: toEmail,
                    subject: `Invoice #${invoiceData.invoice_number || 'New'} Created`,
                    html: `
                        <h3>Hello ${customer.customer_name || 'Customer'},</h3>
                        <p>Please find attached the invoice for your reference.</p>
                        <p><strong>Invoice Number:</strong> ${invoiceData.invoice_number}</p>
                        <p><strong>Total Amount:</strong> ${invoiceData.grand_total || invoiceData.total_amount || 'N/A'}</p>
                        <br>
                        <p>Thank you for your business!</p>
                    `,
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
