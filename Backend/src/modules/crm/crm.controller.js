const crmRequestModel = require("./crm_request.model");
const crmRequestItemsModel = require("./crm_request_items.model");
const crmCatalogModel = require("./crm_catalog.model");
const crmRulesModel = require("./crm_rules.model");
const crmService = require("./crm.service");
const invoiceModel = require("../sales/invoice/invoice.model");
const invoiceItemsModel = require("../sales/invoice/invoice_items.model");
const db = require("../../config/db");
const NumberingService = require("../../utils/numbering.service");

// Catalog Actions
exports.getCatalog = async (req, res) => {
    try {
        const customerId = req.user.customer_id;
        const isAdmin = req.user.role === 'admin' || !customerId;
        
        const StockItemModel = require("../master/stockItem/stockItem.model");
        const allStockItems = await StockItemModel.findAll();

        const catalog = [];
        for (const item of allStockItems) {
            const resolved = await crmService.resolvePrice(item.id, customerId, isAdmin);

            if (resolved) {
                // Check if there are specific catalog settings
                const [catalogSettings] = await db.query(
                    "SELECT * FROM crm_catalog_items WHERE item_id = ? AND deleted_at IS NULL ORDER BY id DESC",
                    [item.id]
                );

                const catItem = catalogSettings && catalogSettings.length > 0 ? catalogSettings[0] : {};

                // Fetch real stock if needed
                const [stockInfo] = await db.query(
                    "SELECT SUM(qty_on_hand) as total_qty FROM stock_balances WHERE item_id = ?",
                    [item.id]
                );
                const realQty = stockInfo && stockInfo[0] ? stockInfo[0].total_qty : 0;

                catalog.push({
                    id: item.id,
                    catalog_rule_id: catItem.id || null,
                    item_id: item.id,
                    is_visible: catItem.is_visible !== undefined ? catItem.is_visible : 1,
                    show_price: catItem.show_price !== undefined ? catItem.show_price : 1,
                    show_qty: catItem.show_qty !== undefined ? catItem.show_qty : 1,
                    display_order: catItem.display_order || 999,
                    description: item.description,
                    stock_number: item.stock_number,
                    price: resolved.price,
                    override_price_default: catItem.override_price_default || null,
                    show_qty: catItem.show_qty !== undefined ? catItem.show_qty : 1,
                    override_qty_default: catItem.override_qty_default || null,
                    system_qty: realQty,
                    currency: "LKR",
                    source: resolved.source
                });
            }
        }

        catalog.sort((a, b) => a.display_order - b.display_order);
        res.json(catalog);
    } catch (error) {
        console.error("Error fetching catalog:", error);
        res.status(500).json({ error: "Failed to fetch catalog" });
    }
};

// Purchase Request Actions
exports.createRequest = async (req, res) => {
    try {
        const { items, customer_id } = req.body; // [{ item_id, quantity }]
        let customerId = req.user.customer_id || customer_id || req.body.customerId;
        const userId = req.user.id;

        if (!items || items.length === 0) return res.status(400).json({ error: "No items provided" });

        // If customerId not provided, check if user email matches any customer
        if (!customerId) {
            const [cust] = await db.query(
                "SELECT id FROM customers WHERE (customer_email = ? OR email = ?) AND deleted_at IS NULL",
                [req.user.email, req.user.email]
            );
            if (cust && cust.length > 0) {
                customerId = cust[0].id;
            }
        }

        // 1. Create Header
        const request = await crmRequestModel.create({
            customer_id: customerId ? Number(customerId) : 0,
            status: "Submitted",
            total_amount: 0, // Will calculate
            created_by: userId
        });

        const requestId = request.id || request.crm_purchase_requests_id; // Handle diff return types if any

        let totalAmount = 0;

        // 2. Process Items
        for (const item of items) {
            const resolved = await crmService.resolvePrice(item.item_id, customerId);
            const price = resolved ? resolved.price : (item.quoted_price || 0);
            const lineTotal = price * item.quantity;
            totalAmount += lineTotal;

            await crmRequestItemsModel.create({
                request_id: requestId,
                item_id: item.item_id,
                quantity: item.quantity,
                quoted_price: price,
                final_price: price // Default to quoted
            });
        }

        // 3. Update Total
        await crmRequestModel.update(requestId, { total_amount: totalAmount });

        res.status(201).json({ message: "Request submitted successfully", requestId });

    } catch (error) {
        console.error("Error creating request:", error);
        res.status(500).json({ error: "Failed to create request" });
    }
};

exports.getRequests = async (req, res) => {
    try {
        const customerId = req.user.customer_id;
        let query = `
            SELECT r.*, 
                   COALESCE(c.customer_name, cu.customer_name, u.name, 'Customer') as customer_name,
                   COALESCE(c.id, cu.id, r.customer_id) as resolved_customer_id
            FROM crm_purchase_requests r
            LEFT JOIN customers c ON r.customer_id = c.id
            LEFT JOIN users u ON r.created_by = u.id
            LEFT JOIN customers cu ON (cu.customer_email = u.email OR cu.email = u.email) AND cu.deleted_at IS NULL
            WHERE r.deleted_at IS NULL
        `;
        const params = [];

        if (customerId) {
            query += " AND (r.customer_id = ? OR cu.id = ?)";
            params.push(customerId, customerId);
        }

        query += " ORDER BY r.created_at DESC";

        const [requests] = await db.query(query, params);
        res.json(requests);
    } catch (error) {
        console.error("Error fetching requests:", error);
        res.status(500).json({ error: "Failed to fetch requests" });
    }
};

exports.convertRequestToOrder = async (req, res) => {
    const connection = await db.getConnection();
    await connection.beginTransaction();
    try {
        const requestId = req.params.id;

        // Use connection for queries to ensure transaction consistency if models support it, 
        // but models use global db pool. Ideally models should accept connection.
        // For now, we'll use direct queries for transaction parts or assume models use the pool 
        // and we hope for the best (Not ideal for strict ACID but common in this codebase pattern if models don't take conn).
        // WAIT: InvoiceController uses connection.query directly. I should do the same for safety.

        const [requests] = await connection.query("SELECT * FROM crm_purchase_requests WHERE id = ?", [requestId]);
        const request = requests[0];

        if (!request) {
            await connection.rollback();
            return res.status(404).json({ error: "Request not found" });
        }
        if (request.status !== "Approved") {
            await connection.rollback();
            return res.status(400).json({ error: "Request must be Approved to convert" });
        }
        if (request.sales_order_id) {
            await connection.rollback();
            return res.status(400).json({ error: "Request already converted" });
        }

        // Fetch Request Items
        const [requestItems] = await connection.query("SELECT * FROM crm_request_items WHERE request_id = ?", [requestId]);

        // Generate Invoice Number
        const invoiceNumber = await NumberingService.generateNextNumber('invoice', 'INV', connection);

        // Create Invoice Header (Sales Order)
        const [invResult] = await connection.query(
            "INSERT INTO invoice (invoice_number, customer_id, invoice_date, status, grand_total, created_by) VALUES (?, ?, ?, ?, ?, ?)",
            [invoiceNumber, request.customer_id, new Date(), 1, request.total_amount, req.user.id] // 1=Draft
        );

        const invoiceId = invResult.insertId;

        // Create Invoice Items
        for (const item of requestItems) {
            await connection.query(
                "INSERT INTO invoice_items (invoice_id, item_id, item_name, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?)",
                [invoiceId, item.item_id, "", item.quantity, item.final_price, item.quantity * item.final_price]
                // item_name empty for now or need to fetch? logic usually requires it.
            );
        }

        // Update Request Status
        await connection.query(
            "UPDATE crm_purchase_requests SET status = ?, sales_order_id = ? WHERE id = ?",
            ["Converted", invoiceId, requestId]
        );

        await connection.commit();
        res.json({ message: "Converted to Sales Order successfully", salesOrderId: invoiceId, invoiceNumber });

    } catch (error) {
        await connection.rollback();
        console.error("Error converting request:", error);
        res.status(500).json({ error: "Failed to convert request" });
    } finally {
        connection.release();
    }
};

exports.updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        await crmRequestModel.update(req.params.id, { status });
        res.json({ message: "Status updated" });
    } catch (error) {
        res.status(500).json({ error: "Failed to update status" });
    }
};

exports.getRequestDetails = async (req, res) => {
    try {
        const requestId = req.params.id;
        const request = await crmRequestModel.findById(requestId);
        if (!request) return res.status(404).json({ error: "Request not found" });

        const items = await crmRequestItemsModel.findWhere({ request_id: requestId });

        // Fetch item descriptions
        const itemsWithDetails = await Promise.all(items.map(async (item) => {
            const stockItem = await require("../master/stockItem/stockItem.model").findById(item.item_id);
            return {
                ...item,
                item_name: stockItem ? (stockItem.description || stockItem.stock_number) : (item.item_name || "Unknown Item"),
                description: stockItem ? stockItem.description : "Unknown Item",
                uom: stockItem ? (stockItem.unit || "Pcs") : "Pcs"
            };
        }));

        let customer = null;
        let customerId = request.customer_id;

        if (customerId && customerId > 0) {
            const [custRows] = await db.query("SELECT * FROM customers WHERE id = ?", [customerId]);
            if (custRows && custRows.length > 0) customer = custRows[0];
        } else if (request.created_by) {
            // If customer_id was not set, look up via creator's user account
            const [userRows] = await db.query("SELECT email FROM users WHERE id = ?", [request.created_by]);
            if (userRows && userRows.length > 0) {
                const userEmail = userRows[0].email;
                const [custRows] = await db.query(
                    "SELECT * FROM customers WHERE (customer_email = ? OR email = ?) AND deleted_at IS NULL",
                    [userEmail, userEmail]
                );
                if (custRows && custRows.length > 0) {
                    customer = custRows[0];
                    customerId = customer.id;
                    await crmRequestModel.update(requestId, { customer_id: customerId });
                }
            }
        }

        res.json({
            ...request,
            customer_id: customerId || request.customer_id,
            customer,
            items: itemsWithDetails
        });
    } catch (error) {
        console.error("Error fetching request details:", error);
        res.status(500).json({ error: "Failed to fetch request details" });
    }
};

// Price Rules Actions
exports.getPriceRules = async (req, res) => {
    try {
        const rules = await crmRulesModel.findAll();
        res.json(rules);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch price rules" });
    }
};

exports.createPriceRule = async (req, res) => {
    try {
        const rule = await crmRulesModel.create(req.body);
        res.status(201).json(rule);
    } catch (error) {
        res.status(500).json({ error: "Failed to create price rule" });
    }
};

exports.updatePriceRule = async (req, res) => {
    try {
        await crmRulesModel.update(req.params.id, req.body);
        res.json({ message: "Price rule updated" });
    } catch (error) {
        res.status(500).json({ error: "Failed to update price rule" });
    }
};

exports.deletePriceRule = async (req, res) => {
    try {
        await crmRulesModel.delete(req.params.id);
        res.json({ message: "Price rule deleted" });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete price rule" });
    }
};

exports.updateCatalogItem = async (req, res) => {
    try {
        const { item_id, is_visible, show_price, show_qty, override_price_default, override_qty_default, display_order } = req.body;
        const userId = req.user.id;

        // Upsert into crm_catalog_items
        const query = `
            INSERT INTO crm_catalog_items 
            (item_id, is_visible, show_price, show_qty, override_price_default, override_qty_default, display_order, created_by, updated_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            is_visible = VALUES(is_visible),
            show_price = VALUES(show_price),
            show_qty = VALUES(show_qty),
            override_price_default = VALUES(override_price_default),
            override_qty_default = VALUES(override_qty_default),
            display_order = VALUES(display_order),
            updated_by = VALUES(updated_by)
        `;

        await db.query(query, [
            item_id, 
            is_visible !== undefined ? is_visible : 1, 
            show_price !== undefined ? show_price : 1, 
            show_qty !== undefined ? show_qty : 1, 
            override_price_default === '' || override_price_default === null ? null : override_price_default, 
            override_qty_default === '' || override_qty_default === null ? null : override_qty_default, 
            display_order || 0, 
            userId, userId
        ]);

        res.json({ message: "Catalog item updated successfully" });
    } catch (error) {
        console.error("Error updating catalog item:", error);
        res.status(500).json({ error: "Failed to update catalog item" });
    }
};

exports.getOrderTracking = async (req, res) => {
    try {
        const customerId = req.user.customer_id;
        if (!customerId) return res.status(403).json({ error: "Access denied. Not a customer." });

        const query = `
            SELECT 
                r.id as request_id, 
                r.request_number, 
                r.status as request_status, 
                r.created_at as request_date,
                i.id as invoice_id,
                i.invoice_number,
                i.invoice_date,
                i.status as invoice_status,
                d.id as do_id,
                d.do_number,
                d.do_date,
                d.status as do_status,
                dn.id as dn_id,
                dn.dn_number,
                dn.dn_date,
                dn.created_at as dn_date_actual
            FROM crm_purchase_requests r
            LEFT JOIN invoice i ON r.sales_order_id = i.id
            LEFT JOIN delivery_orders d ON i.id = d.invoice_id
            LEFT JOIN dispatch_notes dn ON d.dispatch_note_id = dn.id
            WHERE r.customer_id = ? AND r.deleted_at IS NULL
            ORDER BY r.created_at DESC
        `;

        const [rows] = await db.query(query, [customerId]);
        
        // Finalize status mapping for UI
        const trackingData = rows.map(row => {
            let currentStatus = "Request Sent";
            let step = 1;

            if (row.request_status === "Declined") {
                currentStatus = "Request Declined";
                step = -1; // Specific step for declined
            } else if (row.dn_id) {
                currentStatus = "Items Dispatched";
                step = 4;
            } else if (row.do_id) {
                currentStatus = "Delivery Order Created";
                step = 3;
            } else if (row.invoice_id) {
                currentStatus = "Invoice Created";
                step = 2;
            } else if (row.request_status === "Approved") {
                currentStatus = "Request Approved";
                step = 1.5;
            }

            return {
                ...row,
                display_status: currentStatus,
                step: step
            };
        });

        res.json(trackingData);
    } catch (error) {
        console.error("Error fetching order tracking:", error);
        res.status(500).json({ error: "Failed to fetch order tracking" });
    }
};
