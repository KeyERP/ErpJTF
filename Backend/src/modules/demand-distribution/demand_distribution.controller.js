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
            SELECT r.*, u.name as user_name 
            FROM dd_requests r
            JOIN users u ON r.user_id = u.id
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

// Get single demand request details
exports.getRequestDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const [requests] = await db.query("SELECT r.*, u.name as user_name FROM dd_requests r JOIN users u ON r.user_id = u.id WHERE r.id = ?", [id]);
        
        if (requests.length === 0) {
            return res.status(404).json({ success: false, message: "Request not found" });
        }

        const [items] = await db.query(`
            SELECT ri.*, si.description as item_name, si.stock_number 
            FROM dd_request_items ri
            JOIN stock_items si ON ri.item_id = si.id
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

        // Update Demand Request Status
        const [result] = await db.query(
            "UPDATE dd_requests SET status = 'Approved', approved_at = NOW(), approved_by = ?, updated_by = ? WHERE id = ?",
            [userId, userId, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Request not found" });
        }

        res.json({ success: true, message: "Request approved and marked as Processing" });
    } catch (error) {
        console.error("Error approving request:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Create a distribution (delivery)
exports.createDistribution = async (req, res) => {
    try {
        const { request_id, tracking_number, notes } = req.body;

        if (!request_id) {
            return res.status(400).json({ success: false, message: "Request ID is required" });
        }

        // Check if request is approved
        const [[request]] = await db.query("SELECT status FROM dd_requests WHERE id = ?", [request_id]);
        if (!request) return res.status(404).json({ success: false, message: "Request not found" });
        if (request.status !== 'Approved') {
            return res.status(400).json({ success: false, message: "Request must be Approved before distribution" });
        }

        const [result] = await db.query(
            "INSERT INTO dd_distributions (request_id, tracking_number, status, notes) VALUES (?, ?, ?, ?)",
            [request_id, tracking_number || '', 'Shipped', notes || '']
        );

        // Update request status to Delivered (or partially delivered, but for now let's say Delivered when shipped)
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
