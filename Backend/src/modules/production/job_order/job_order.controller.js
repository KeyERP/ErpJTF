const jobOrderModel = require("./job_order.model");
const db = require("../../../config/db");

exports.createJobOrder = async (req, res) => {
    try {
        const { demand_source, reference_no, stock_item_id, quantity, weight, uom, start_date, end_date, remarks, iid_id } = req.body;
        const userId = req.user ? req.user.id : null;

        let mr_id = null;
        if (iid_id) {
            const [iidRows] = await db.query("SELECT mr_id FROM production_internal_issues WHERE id = ?", [iid_id]);
            if (iidRows.length > 0) {
                mr_id = iidRows[0].mr_id;
            }
        }

        const jo = await jobOrderModel.create({
            demand_source,
            reference_no,
            stock_item_id,
            quantity,
            weight,
            uom,
            start_date,
            end_date,
            remarks,
            iid_id,
            mr_id,
            status: 'Draft',
            created_by: userId
        });

        res.status(201).json({ message: "Job Order created successfully", jobOrderId: jo.id, jo_number: jo.jo_number });
    } catch (error) {
        console.error("Error creating Job Order:", error);
        res.status(500).json({ error: "Failed to create Job Order" });
    }
};

exports.getAllJobOrders = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT jo.*, si.description as item_name 
            FROM production_job_orders jo
            LEFT JOIN stock_items si ON jo.stock_item_id = si.id
            WHERE jo.deleted_at IS NULL
            ORDER BY jo.created_at DESC
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching Job Orders:", error);
        res.status(500).json({ error: "Failed to fetch Job Orders" });
    }
};

exports.getJobOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query(`
            SELECT jo.*, si.description as item_name 
            FROM production_job_orders jo
            LEFT JOIN stock_items si ON jo.stock_item_id = si.id
            WHERE jo.id = ? AND jo.deleted_at IS NULL
        `, [id]);
        
        if (rows.length === 0) return res.status(404).json({ error: "Job Order not found" });
        res.status(200).json(rows[0]);
    } catch (error) {
        console.error("Error fetching Job Order:", error);
        res.status(500).json({ error: "Failed to fetch Job Order" });
    }
};

exports.updateJobOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const userId = req.user ? req.user.id : null;

        await jobOrderModel.update(id, { status, updated_by: userId });
        res.status(200).json({ message: `Job Order status updated to ${status}` });
    } catch (error) {
        console.error("Error updating Job Order status:", error);
        res.status(500).json({ error: "Failed to update Job Order status" });
    }
};
