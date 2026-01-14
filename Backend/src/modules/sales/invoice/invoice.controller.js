const { makeBaseController } = require("../../master/_shared/base.controller");
const InvoiceModel = require("./invoice.model");
const InvoiceItemsModel = require("./invoice_items.model");
const db = require("../../../config/db");

const baseController = makeBaseController(InvoiceModel);

const InvoiceController = {
    ...baseController,

    // Override create to handle master-detail insertion
    create: async (req, res) => {
        try {
            const { items, ...invoiceData } = req.body;

            // 1. Create Invoice Header
            const result = await InvoiceModel.create(invoiceData);

            // Handle different return types from BaseModel/mysql2
            const invoiceId = result.insertId || result.id;

            if (!invoiceId) {
                throw new Error("Failed to create invoice header");
            }

            // 2. Create Invoice Items
            if (items && Array.isArray(items) && items.length > 0) {
                for (const item of items) {
                    await InvoiceItemsModel.create({
                        ...item,
                        invoice_id: invoiceId
                    });
                }
            }

            res.status(201).json({
                success: true,
                message: "Invoice created successfully",
                id: invoiceId,
                invoice_number: result.invoice_number || invoiceData.invoice_number
            });

        } catch (err) {
            console.error("CREATE INVOICE ERROR:", err);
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
    }
};

module.exports = InvoiceController;
