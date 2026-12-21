const db = require("../../config/db");
const DistributionModel = require("./distribution.model");
const DistributionItemsModel = require("./distribution_items.model");
const CustomerModel = require("../master/customer/customer.model");
const WarehouseModel = require("../master/warehouse/warehouse.model");
const stockTransactionService = require("../inventory/stock_transaction/stock_transaction.service");
const numberToWords = require("../../utils/numberToWords");
const companyConfig = require("../../config/company.config");

const DistributionController = {
    // List all distributors
    getDistributors: async (req, res) => {
        try {
            const [rows] = await db.query("SELECT * FROM customers WHERE is_distributor = 1");
            res.json({ success: true, data: rows });
        } catch (err) {
            res.status(500).json({ ok: false, message: err.message });
        }
    },

    // Assign Customer as Distributor & Create Virtual Warehouse
    assignDistributor: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { customerId } = req.params;
            const customer = await CustomerModel.findById(customerId);
            if (!customer) throw new Error("Customer not found");

            // Create Virtual Warehouse for this distributor if not exists
            let warehouseId = customer.virtual_warehouse_id;
            if (!warehouseId) {
                // Manually insert into warehouses table
                const [whResult] = await connection.query(
                    "INSERT INTO warehouses (warehouse_name, warehouse_code, is_active, created_at) VALUES (?, ?, ?, ?)",
                    [`Distributor: ${customer.customer_name} (Virtual)`, `VWH-${customer.customer_code || customer.id}`, 1, new Date()]
                );
                warehouseId = whResult.insertId;
            }

            await connection.query(
                "UPDATE customers SET is_distributor = 1, virtual_warehouse_id = ? WHERE id = ?",
                [warehouseId, customerId]
            );

            await connection.commit();
            res.json({ success: true, message: "Distributor assigned successfully", warehouseId });
        } catch (err) {
            await connection.rollback();
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    // 2. Record Issue (Sale) from Distributor
    createIssue: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { distributor_id, customer_id, issue_date, items, remarks } = req.body;
            const userId = req.user ? req.user.id : 1; // Fallback for dev

            // 1. Create Issue Header
            const [issueResult] = await connection.query(
                "INSERT INTO distribution_issues (issue_number, distributor_id, customer_id, issue_date, remarks, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                [`DIS-${Date.now()}`, distributor_id, customer_id || null, issue_date, remarks || '', 1, new Date()]
            );
            const issueId = issueResult.insertId;

            // 2. Create Items & Deduct from Distributor's Virtual Stock
            const [distributors] = await connection.query("SELECT virtual_warehouse_id FROM customers WHERE id = ?", [distributor_id]);
            const vwhId = distributors[0].virtual_warehouse_id;

            for (const item of items) {
                await connection.query(
                    "INSERT INTO distribution_issue_items (issue_id, item_id, quantity, unit_price, uom) VALUES (?, ?, ?, ?, ?)",
                    [issueId, item.item_id, item.quantity, item.unit_price, item.uom]
                );

                // Deduct stock from Virtual Warehouse
                await stockTransactionService.createTransaction({
                    txn_type: 'ISSUE',
                    item_id: item.item_id,
                    from_warehouse_id: vwhId,
                    quantity: item.quantity,
                    reference_doc_type: 'DIST_ISSUE',
                    reference_doc_id: issueId,
                    created_by: userId
                });
            }

            await connection.commit();
            res.status(201).json({ success: true, message: "Issue recorded", id: issueId });
        } catch (err) {
            await connection.rollback();
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    // 3. Convert Issue to Invoice
    generateInvoice: async (req, res) => {
        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const { issueId } = req.params;
            const [issues] = await db.query("SELECT * FROM distribution_issues WHERE id = ?", [issueId]);
            if (issues.length === 0) throw new Error("Issue not found");
            const issue = issues[0];

            if (issue.status === 3) throw new Error("Invoice already generated for this issue");

            const [items] = await db.query("SELECT * FROM distribution_issue_items WHERE issue_id = ?", [issueId]);
            
            // Prepare Invoice Data
            let subTotal = 0;
            items.forEach(it => subTotal += (parseFloat(it.quantity) * parseFloat(it.unit_price)));
            const vatAmount = subTotal * 0.18;
            const grandTotal = subTotal + vatAmount;

            // Generate Invoice Number
            const dateObj = new Date();
            const prefix = `${dateObj.getFullYear().toString().slice(-2)}${dateObj.toLocaleString('en-US', { month: 'short' }).toUpperCase()}`;
            const orgCode = companyConfig.organizationCode || "ORG";
            const invNumber = `${prefix}_${orgCode}_DIST_${issueId}`;

            const [invResult] = await connection.query(
                "INSERT INTO invoice (invoice_number, customer_id, invoice_date, sub_total, vat_amount, grand_total, amount_in_words, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [invNumber, issue.customer_id || issue.distributor_id, new Date(), subTotal, vatAmount, grandTotal, numberToWords(grandTotal), 1, new Date()]
            );
            const invoiceId = invResult.insertId;

            // Insert Items (Modified for standard invoice_items table)
            for (const item of items) {
                // Need item_name for invoice_items
                const [itemInfo] = await connection.query("SELECT description FROM stock_items WHERE id = ?", [item.item_id]);
                const itemName = itemInfo[0] ? itemInfo[0].description : 'Item';

                await connection.query(
                    "INSERT INTO invoice_items (invoice_id, item_id, item_name, quantity, uom, price, total) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [invoiceId, item.item_id, itemName, item.quantity, item.uom, item.unit_price, item.quantity * item.unit_price]
                );
            }

            // Update Issue Status
            await connection.query("UPDATE distribution_issues SET status = 3, invoice_id = ? WHERE id = ?", [invoiceId, issueId]);

            await connection.commit();
            res.json({ success: true, message: "Invoice generated successfully", invoiceId, invoiceNumber: invNumber });
        } catch (err) {
            await connection.rollback();
            res.status(500).json({ ok: false, message: err.message });
        } finally {
            connection.release();
        }
    },

    // 4. Get all distribution issues
    getIssues: async (req, res) => {
        try {
            const sql = `
                SELECT di.*, 
                       c1.customer_name as distributor_name, 
                       c2.customer_name as end_customer_name,
                       i.invoice_number,
                       (SELECT SUM(quantity * unit_price) FROM distribution_issue_items WHERE issue_id = di.id) as total_amount
                FROM distribution_issues di
                JOIN customers c1 ON di.distributor_id = c1.id
                LEFT JOIN customers c2 ON di.customer_id = c2.id
                LEFT JOIN invoice i ON di.invoice_id = i.id
                ORDER BY di.created_at DESC
                LIMIT 50
            `;
            const [rows] = await db.query(sql);
            res.json({ success: true, data: rows });
        } catch (err) {
            res.status(500).json({ ok: false, message: err.message });
        }
    }
};

module.exports = DistributionController;
