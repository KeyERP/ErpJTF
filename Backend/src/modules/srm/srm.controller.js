const srmService = require("./srm.service");
const srmRequestModel = require("./srm_request.model");
const srmRequestItemsModel = require("./srm_request_items.model");
const poModel = require("./purchase_order.model");
const poItemsModel = require("./purchase_order_items.model");
const db = require("../../config/db");
const NumberingService = require("../../utils/numbering.service");

exports.getCatalog = async (req, res) => {
    try {
        const isAdmin = req.user.role === 'admin';
        const catalog = await srmService.getCatalog(req.user.supplier_id, isAdmin);
        res.json(catalog);
    } catch (error) {
        console.error("Error fetching SRM catalog:", error);
        res.status(500).json({ error: "Failed to fetch procurement catalog" });
    }
};

exports.updateCatalogItem = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: "Access denied. Admins only." });
        }
        await srmService.updateCatalogItem(req.body, req.user.id);
        res.json({ message: "Catalog item updated successfully" });
    } catch (error) {
        console.error("Error updating catalog item:", error);
        res.status(500).json({ error: "Failed to update catalog item" });
    }
};

exports.submitRequest = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const { items, notes } = req.body;
        const supplierId = req.user.supplier_id;

        if (!supplierId) {
            await connection.rollback();
            return res.status(403).json({ error: "Access denied. Not a supplier." });
        }

        if (!items || items.length === 0) {
            await connection.rollback();
            return res.status(400).json({ error: "No items provided" });
        }

        // Calculate total
        const totalAmount = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);

        // 1. Create Request Header
        const [result] = await connection.query(
            "INSERT INTO srm2_requests (request_number, supplier_id, total_amount, notes, status, created_by) VALUES (?, ?, ?, ?, ?, ?)",
            [await NumberingService.generateNextNumber('srm_request', 'SR', connection), supplierId, totalAmount, notes, 'Pending', req.user.id]
        );
        const requestId = result.insertId;

        // 2. Create Request Items
        for (const item of items) {
            await connection.query(
                "INSERT INTO srm2_request_items (request_id, item_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)",
                [requestId, item.item_id, item.quantity, item.unit_price, item.quantity * item.unit_price]
            );
        }

        await connection.commit();
        res.status(201).json({ message: "Request submitted successfully", requestId });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Error submitting SRM request:", error);
        res.status(500).json({ error: "Failed to submit request" });
    } finally {
        if (connection) connection.release();
    }
};

exports.getRequests = async (req, res) => {
    try {
        const supplierId = req.user.supplier_id;
        const isAdmin = req.user.role === 'admin';

        let query = `
            SELECT r.*, s.supplier_name 
            FROM srm2_requests r
            JOIN suppliers s ON r.supplier_id = s.id
            WHERE r.deleted_at IS NULL
        `;
        const params = [];

        if (!isAdmin && supplierId) {
            query += " AND r.supplier_id = ?";
            params.push(supplierId);
        } else if (!isAdmin && !supplierId) {
            return res.status(403).json({ error: "Access denied" });
        }

        query += " ORDER BY r.created_at DESC";

        const [requests] = await db.query(query, params);

        // Fetch items for each request (could be optimized with a JOIN + GROUP BY but this is cleaner for now)
        const requestsWithItems = await Promise.all(requests.map(async (req) => {
            const [items] = await db.query(`
                SELECT ri.*, si.description, si.stock_number 
                FROM srm2_request_items ri
                JOIN stock_items si ON ri.item_id = si.id
                WHERE ri.request_id = ?
            `, [req.id]);
            return { ...req, items };
        }));

        res.json(requestsWithItems);
    } catch (error) {
        console.error("Error fetching SRM requests:", error);
        res.status(500).json({ error: "Failed to fetch requests" });
    }
};

exports.getRequestDetails = async (req, res) => {
    try {
        const [requests] = await db.query("SELECT * FROM srm2_requests WHERE id = ?", [req.params.id]);
        if (requests.length === 0) return res.status(404).json({ error: "Request not found" });

        const [items] = await db.query(`
            SELECT ri.*, si.description, si.stock_number 
            FROM srm2_request_items ri
            JOIN stock_items si ON ri.item_id = si.id
            WHERE ri.request_id = ?
        `, [req.params.id]);

        res.json({ ...requests[0], items });
    } catch (error) {
        console.error("Error fetching request details:", error);
        res.status(500).json({ error: "Failed to fetch request details" });
    }
};

exports.convertRequestToPO = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const requestId = req.params.id;

        const [requests] = await connection.query("SELECT * FROM srm2_requests WHERE id = ?", [requestId]);
        const request = requests[0];

        if (!request) {
            await connection.rollback();
            return res.status(404).json({ error: "Request not found" });
        }

        if (request.status === 'Converted') {
            await connection.rollback();
            return res.status(400).json({ error: "Request already converted to PO" });
        }

        // 1. Create PO Header
        const poNumber = await NumberingService.generateNextNumber('purchase_order', 'PO', connection);
        const poNotes = `Converted from SRM Request ${request.request_number}. ${request.notes || ''}`.trim();
        const [poResult] = await connection.query(
            "INSERT INTO srm2_purchase_orders (po_number, supplier_id, order_date, status, total_amount, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [poNumber, request.supplier_id, new Date(), 'Draft', request.total_amount, poNotes, req.user.id]
        );
        const poId = poResult.insertId;

        // 2. Create PO Items
        const [requestItems] = await connection.query("SELECT * FROM srm2_request_items WHERE request_id = ?", [requestId]);
        for (const item of requestItems) {
            await connection.query(
                "INSERT INTO srm2_purchase_order_items (po_id, item_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)",
                [poId, item.item_id, item.quantity, item.unit_price, item.total_price]
            );
        }

        // 3. Update Request Status
        await connection.query(
            "UPDATE srm2_requests SET status = 'Converted', po_id = ? WHERE id = ?",
            [poId, requestId]
        );

        await connection.commit();
        res.json({ message: "Request converted to Purchase Order successfully", poId, poNumber });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Error converting request to PO:", error);
        res.status(500).json({ error: "Failed to convert request" });
    } finally {
        if (connection) connection.release();
    }
};

exports.getPurchaseOrders = async (req, res) => {
    try {
        const isAdmin = req.user.role === 'admin';
        const supplierId = req.user.supplier_id;

        let query = `
            SELECT po.*, s.supplier_name 
            FROM srm2_purchase_orders po
            JOIN suppliers s ON po.supplier_id = s.id
            WHERE po.deleted_at IS NULL
        `;
        const params = [];

        if (!isAdmin && supplierId) {
            query += " AND po.supplier_id = ?";
            params.push(supplierId);
        }

        query += " ORDER BY po.created_at DESC";

        const [orders] = await db.query(query, params);

        const ordersWithItems = await Promise.all(orders.map(async (order) => {
            const [items] = await db.query(`
                SELECT poi.*, si.description, si.stock_number, si.unit
                FROM srm2_purchase_order_items poi
                LEFT JOIN stock_items si ON poi.item_id = si.id
                WHERE poi.po_id = ?
            `, [order.id]);

            const total_qty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
            const item_names = items.map(i => i.description || i.stock_number).filter(Boolean);
            const forecastMatch = (order.notes || '').match(/(FCREQ-\d+)/i);
            const forecast_reference = forecastMatch ? forecastMatch[1] : null;

            return {
                ...order,
                items,
                total_qty,
                item_names,
                forecast_reference
            };
        }));

        res.json(ordersWithItems);
    } catch (error) {
        console.error("Error fetching Purchase Orders:", error);
        res.status(500).json({ error: "Failed to fetch purchase orders" });
    }
};

exports.getPurchaseOrderDetails = async (req, res) => {
    try {
        const [orders] = await db.query(`
            SELECT po.*, s.supplier_name, s.supplier_code, s.supplier_email
            FROM srm2_purchase_orders po
            JOIN suppliers s ON po.supplier_id = s.id
            WHERE po.id = ?
        `, [req.params.id]);
        
        if (orders.length === 0) return res.status(404).json({ error: "Purchase Order not found" });

        const [items] = await db.query(`
            SELECT poi.*, si.description, si.stock_number, si.unit
            FROM srm2_purchase_order_items poi
            LEFT JOIN stock_items si ON poi.item_id = si.id
            WHERE poi.po_id = ?
        `, [req.params.id]);

        const total_qty = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
        const forecastMatch = (orders[0].notes || '').match(/(FCREQ-\d+)/i);
        const forecast_reference = forecastMatch ? forecastMatch[1] : null;

        res.json({ ...orders[0], items, total_qty, forecast_reference });
    } catch (error) {
        console.error("Error fetching PO details:", error);
        res.status(500).json({ error: "Failed to fetch PO details" });
    }
};

exports.createPurchaseOrder = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const { supplier_id, order_date, expected_date, notes, items, forecast_id, srm_id } = req.body;

        if (!items || items.length === 0) {
            throw new Error("No items provided");
        }

        const poNumber = await NumberingService.generateNextNumber('purchase_order', 'PO', connection);
        const totalAmount = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);

        const [result] = await connection.query(
            "INSERT INTO srm2_purchase_orders (po_number, supplier_id, order_date, expected_date, status, total_amount, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [poNumber, supplier_id, order_date || new Date(), expected_date, 'Sent', totalAmount, notes, req.user.id]
        );
        const poId = result.insertId;

        for (const item of items) {
            await connection.query(
                "INSERT INTO srm2_purchase_order_items (po_id, item_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)",
                [poId, item.item_id, item.quantity, item.unit_price, item.quantity * item.unit_price]
            );
        }

        // Link with forecast request if provided
        if (forecast_id) {
            await connection.query(
                "UPDATE forecast_requests SET linked_document_id = ?, linked_document_type = 'Purchase Order' WHERE id = ?",
                [poId, forecast_id]
            );
        }

        // Link with SRM request if provided
        if (srm_id) {
            await connection.query(
                "UPDATE srm2_requests SET status = 'Converted' WHERE id = ?",
                [srm_id]
            );
        }

        await connection.commit();
        res.status(201).json({ message: "Purchase Order created successfully", poId, poNumber });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Error creating PO:", error);
        res.status(500).json({ error: error.message || "Failed to create PO" });
    } finally {
        if (connection) connection.release();
    }
};

exports.getActivePOs = async (req, res) => {
    try {
        const { supplier_id } = req.query;
        let query = `
            SELECT po.id, po.po_number, po.supplier_id, s.supplier_name 
            FROM srm2_purchase_orders po
            JOIN suppliers s ON po.supplier_id = s.id
            WHERE po.status IN ('Approved', 'Confirmed', 'Received') 
            AND po.deleted_at IS NULL
        `;
        const params = [];

        if (supplier_id) {
            query += " AND po.supplier_id = ?";
            params.push(supplier_id);
        }

        const [orders] = await db.query(query, params);
        res.json(orders);
    } catch (error) {
        console.error("Error fetching active POs:", error);
        res.status(500).json({ error: "Failed to fetch active POs" });
    }
};

exports.updateRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        if (!['Approved', 'Rejected', 'Pending', 'Submitted'].includes(status)) {
            return res.status(400).json({ error: "Invalid status" });
        }

        await db.query(
            "UPDATE srm2_requests SET status = ? WHERE id = ?",
            [status, id]
        );
        
        res.json({ message: `Request status updated to ${status} successfully` });
    } catch (error) {
        console.error("Error updating request status:", error);
        res.status(500).json({ error: "Failed to update request status" });
    }
};

exports.updatePurchaseOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        const validStatuses = ['Draft', 'Sent', 'Approved', 'Received', 'Cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: "Invalid status" });
        }

        // If supplier, ensure they own the PO
        if (req.user && req.user.role === 'supplier' && req.user.supplier_id) {
            const [check] = await db.query("SELECT supplier_id FROM srm2_purchase_orders WHERE id = ?", [id]);
            if (check.length === 0 || check[0].supplier_id !== req.user.supplier_id) {
                return res.status(403).json({ error: "Access denied to this purchase order" });
            }
        }

        await db.query(
            "UPDATE srm2_purchase_orders SET status = ? WHERE id = ?",
            [status, id]
        );
        
        res.json({ message: `Purchase Order status updated to ${status} successfully` });
    } catch (error) {
        console.error("Error updating PO status:", error);
        res.status(500).json({ error: "Failed to update PO status" });
    }
};
