const db = require("../../config/db");
const NumberingService = require("../../utils/numbering.service");

// Create a new demand request
exports.createRequest = async (req, res) => {
    const connection = await db.getConnection();
    await connection.beginTransaction();
    try {
        const { items, notes, justification } = req.body;
        const userId = req.user.id;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, message: "Items are required" });
        }

        // Generate Request Number
        const requestNumber = await NumberingService.generateNextNumber('demand_request', 'DREQ', connection);

        // Insert Header
        const [headerResult] = await connection.query(
            "INSERT INTO dd_requests (request_number, user_id, status, notes, justification, created_by) VALUES (?, ?, ?, ?, ?, ?)",
            [requestNumber, userId, 'Pending', notes || '', justification || '', userId]
        );

        const requestId = headerResult.insertId;

        // Insert Items
        for (const item of items) {
            await connection.query(
                "INSERT INTO dd_request_items (request_id, item_id, quantity) VALUES (?, ?, ?)",
                [requestId, item.item_id, item.quantity]
            );
        }

        await connection.commit();
        res.status(201).json({ success: true, message: "Demand request created successfully", requestId, requestNumber });
    } catch (error) {
        await connection.rollback();
        console.error("Error creating demand request:", error);
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

// Get all demand requests
exports.getAllRequests = async (req, res) => {
    try {
        const query = `
            SELECT r.*, u.name as user_name, w.warehouse_name 
            FROM dd_requests r
            JOIN users u ON r.user_id = u.id
            LEFT JOIN warehouses w ON r.warehouse_id = w.id
            WHERE r.deleted_at IS NULL
            ORDER BY r.created_at DESC
        `;
        const [requests] = await db.query(query);
        res.json({ success: true, data: requests });
    } catch (error) {
        console.error("Error fetching demand requests:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get only Approved requests (eligible for Delivery Order creation)
exports.getApprovedRequests = async (req, res) => {
    try {
        const [requests] = await db.query(`
            SELECT r.*, u.name as user_name, w.warehouse_name
            FROM dd_requests r
            JOIN users u ON r.user_id = u.id
            LEFT JOIN warehouses w ON r.warehouse_id = w.id
            WHERE r.deleted_at IS NULL
              AND r.status IN ('Approved')
            ORDER BY r.created_at DESC
        `);

        // Attach items for each request
        for (const req of requests) {
            const [items] = await db.query(`
                SELECT ri.*, si.description as item_name, si.stock_number, si.unit as uom, w.warehouse_name
                FROM dd_request_items ri
                JOIN stock_items si ON ri.item_id = si.id
                LEFT JOIN warehouses w ON ri.warehouse_id = w.id
                WHERE ri.request_id = ?
            `, [req.id]);
            req.items = items;
        }

        res.json({ success: true, data: requests });
    } catch (error) {
        console.error("Error fetching approved requests:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get single demand request details
exports.getRequestDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const [requests] = await db.query(
            `SELECT r.*, u.name as user_name, w.warehouse_name 
             FROM dd_requests r 
             JOIN users u ON r.user_id = u.id 
             LEFT JOIN warehouses w ON r.warehouse_id = w.id 
             WHERE r.id = ?`,
            [id]
        );
        
        if (requests.length === 0) {
            return res.status(404).json({ success: false, message: "Request not found" });
        }

        const [items] = await db.query(`
            SELECT ri.*, si.description as item_name, si.stock_number, si.unit as uom, w.warehouse_name
            FROM dd_request_items ri
            JOIN stock_items si ON ri.item_id = si.id
            LEFT JOIN warehouses w ON ri.warehouse_id = w.id
            WHERE ri.request_id = ?
        `, [id]);

        res.json({ success: true, data: { ...requests[0], items } });
    } catch (error) {
        console.error("Error fetching request details:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Approve a demand request
exports.approveRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Check if user is admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: "Only admins can approve requests" });
        }

        const { items, agent_name, agent_nic, agent_vehicle } = req.body;
        const firstWarehouseId = items && items.length > 0 ? items[0].warehouse_id : null;

        // Update Demand Request Status and save Agent Details & fallback Warehouse ID
        const [result] = await db.query(
            `UPDATE dd_requests 
             SET status = 'Approved', 
                 warehouse_id = ?,
                 agent_name = ?, 
                 agent_nic = ?, 
                 agent_vehicle = ?, 
                 approved_at = NOW(), 
                 approved_by = ?, 
                 updated_by = ? 
             WHERE id = ?`,
            [
                firstWarehouseId || null,
                agent_name || null,
                agent_nic || null,
                agent_vehicle || null,
                userId,
                userId,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Request not found" });
        }

        // Update warehouse_id on each item details
        if (items && Array.isArray(items)) {
            for (const item of items) {
                if (item.id && item.warehouse_id) {
                    await db.query(
                        "UPDATE dd_request_items SET warehouse_id = ? WHERE id = ? AND request_id = ?",
                        [item.warehouse_id, item.id, id]
                    );
                }
            }
        }


        res.json({ success: true, message: "Request approved successfully" });
    } catch (error) {
        console.error("Error approving request:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Create a distribution (legacy — kept for backward compat)
exports.createDistribution = async (req, res) => {
    try {
        const { request_id, tracking_number, notes } = req.body;

        if (!request_id) {
            return res.status(400).json({ success: false, message: "Request ID is required" });
        }

        // Check if request is approved
        const [[request]] = await db.query("SELECT status FROM dd_requests WHERE id = ?", [request_id]);
        if (!request) return res.status(404).json({ success: false, message: "Request not found" });
        if (request.status !== 'Approved' && request.status !== 'Processing') {
            if (request.status === 'Delivered') {
                return res.status(400).json({ success: false, message: "Request is already Delivered" });
            }
            return res.status(400).json({ success: false, message: "Request must be Approved before distribution" });
        }

        const [result] = await db.query(
            "INSERT INTO dd_distributions (request_id, tracking_number, status, notes) VALUES (?, ?, ?, ?)",
            [request_id, tracking_number || '', 'Shipped', notes || '']
        );

        // Update request status to Delivered
        await db.query("UPDATE dd_requests SET status = 'Delivered' WHERE id = ?", [request_id]);

        res.status(201).json({ success: true, message: "Distribution record created successfully", distributionId: result.insertId });
    } catch (error) {
        console.error("Error creating distribution:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get all distributions
exports.getAllDistributions = async (req, res) => {
    try {
        const query = `
            SELECT d.*, r.request_number, u.name as user_name
            FROM dd_distributions d
            JOIN dd_requests r ON d.request_id = r.id
            JOIN users u ON r.user_id = u.id
            ORDER BY d.created_at DESC
        `;
        const [distributions] = await db.query(query);
        res.json({ success: true, data: distributions });
    } catch (error) {
        console.error("Error fetching distributions:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get all demanded items with request and user info
exports.getItemsSummary = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;
        
        let query = `
            SELECT 
                ri.id as request_item_id,
                ri.request_id,
                ri.quantity,
                r.request_number,
                r.request_date,
                r.status,
                r.user_id,
                u.name as user_name,
                si.stock_number,
                si.description as item_description,
                si.unit as uom
            FROM dd_request_items ri
            JOIN dd_requests r ON ri.request_id = r.id
            JOIN users u ON r.user_id = u.id
            JOIN stock_items si ON ri.item_id = si.id
            WHERE r.deleted_at IS NULL
        `;
        
        const params = [];
        if (userRole !== 'admin' && userRole !== 'manager') {
            query += ` AND r.user_id = ?`;
            params.push(userId);
        }
        
        query += ` ORDER BY r.created_at DESC`;
        
        const [items] = await db.query(query, params);
        res.json({ success: true, data: items });
    } catch (error) {
        console.error("Error fetching demanded items summary:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// TRACKING PIPELINE
// Returns every demand request with its linked Delivery Order and Invoice
// so the frontend can render a full Demand → DO → Invoice pipeline.
// ─────────────────────────────────────────────────────────────────────────────
exports.getTrackingPipeline = async (req, res) => {
    try {
        // 1. Fetch all (non-deleted) demand requests with the user who made them
        const [requests] = await db.query(`
            SELECT 
                r.id,
                r.request_number,
                r.status          AS request_status,
                r.request_date,
                r.notes,
                r.created_at,
                u.name            AS user_name,
                r.user_id,
                r.warehouse_id,
                r.agent_name,
                r.agent_nic,
                r.agent_vehicle,
                w.warehouse_name
            FROM dd_requests r
            JOIN users u ON r.user_id = u.id
            LEFT JOIN warehouses w ON r.warehouse_id = w.id
            WHERE r.deleted_at IS NULL
            ORDER BY r.created_at DESC
        `);

        if (!requests.length) {
            return res.json({ success: true, data: [] });
        }

        const requestIds = requests.map(r => r.id);

        // 2. Fetch all delivery orders linked to these demand requests
        const [deliveryOrders] = await db.query(`
            SELECT 
                do.id,
                do.do_number,
                do.do_date,
                do.demand_request_id,
                do.status         AS do_status,
                do.created_at     AS do_created_at
            FROM delivery_orders do
            WHERE do.demand_request_id IN (?)
              AND do.deleted_at IS NULL
        `, [requestIds]);

        // 3. Fetch all invoices linked to those delivery orders
        const doIds = deliveryOrders.map(d => d.id);
        let invoices = [];
        if (doIds.length) {
            const [invRows] = await db.query(`
                SELECT 
                    i.id,
                    i.invoice_number,
                    i.invoice_date,
                    i.do_id,
                    i.demand_request_id,
                    i.grand_total,
                    i.delivery_status,
                    i.is_active
                FROM invoice i
                WHERE (i.do_id IN (?) OR i.demand_request_id IN (?))
                  AND i.deleted_at IS NULL
            `, [doIds, requestIds]);
            invoices = invRows;
        }

        // 4. Fetch items for each request
        const [allItems] = await db.query(`
            SELECT 
                ri.request_id,
                ri.quantity,
                ri.warehouse_id,
                si.stock_number,
                si.description AS item_description,
                si.unit        AS uom,
                w.warehouse_name
            FROM dd_request_items ri
            JOIN stock_items si ON ri.item_id = si.id
            LEFT JOIN warehouses w ON ri.warehouse_id = w.id
            WHERE ri.request_id IN (?)
        `, [requestIds]);

        // 5. Build lookup maps
        const doByRequest = {};
        deliveryOrders.forEach(d => {
            if (!doByRequest[d.demand_request_id]) doByRequest[d.demand_request_id] = [];
            doByRequest[d.demand_request_id].push(d);
        });

        const invByDo = {};
        const invByRequest = {};
        invoices.forEach(i => {
            if (i.do_id) {
                if (!invByDo[i.do_id]) invByDo[i.do_id] = [];
                invByDo[i.do_id].push(i);
            }
            if (i.demand_request_id) {
                if (!invByRequest[i.demand_request_id]) invByRequest[i.demand_request_id] = [];
                invByRequest[i.demand_request_id].push(i);
            }
        });

        const itemsByRequest = {};
        allItems.forEach(item => {
            if (!itemsByRequest[item.request_id]) itemsByRequest[item.request_id] = [];
            itemsByRequest[item.request_id].push(item);
        });

        // 6. Assemble the full pipeline per request
        const pipeline = requests.map(r => {
            const dos = doByRequest[r.id] || [];
            const dosWithInvoices = dos.map(d => ({
                ...d,
                invoices: invByDo[d.id] || []
            }));

            // Any invoices linked directly to the request (no DO yet)
            const directInvoices = (invByRequest[r.id] || []).filter(
                i => !i.do_id || !doIds.includes(i.do_id)
            );

            return {
                ...r,
                items: itemsByRequest[r.id] || [],
                delivery_orders: dosWithInvoices,
                direct_invoices: directInvoices,
                // Convenience pipeline stage
                stage: _getPipelineStage(r, dos, [...dosWithInvoices.flatMap(d => d.invoices), ...directInvoices])
            };
        });

        res.json({ success: true, data: pipeline });
    } catch (error) {
        console.error("Error fetching tracking pipeline:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

function _getPipelineStage(request, dos, invoices) {
    if (request.request_status === 'Delivered') return 'delivered';
    if (invoices.length > 0) return 'invoiced';
    if (dos.length > 0) return 'do_created';
    if (request.request_status === 'Processing') return 'processing';
    if (request.request_status === 'Approved') return 'approved';
    if (request.request_status === 'Rejected') return 'rejected';
    return 'pending';
}
