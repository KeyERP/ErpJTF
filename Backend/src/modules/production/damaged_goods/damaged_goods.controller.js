const damagedGoodsModel = require("./damaged_goods.model");
const db = require("../../../config/db");

// Get all damaged goods records with filters
exports.getAll = async (req, res) => {
    try {
        const { job_order_id, batch_no, action_taken, search, from_date, to_date } = req.query;
        let query = `
            SELECT 
                dg.*,
                w.warehouse_name,
                jo.jo_number as jo_code,
                jo.remarks as jo_remarks,
                u.name as reported_by_name
            FROM production_damaged_goods dg
            LEFT JOIN warehouses w ON dg.warehouse_id = w.id
            LEFT JOIN production_job_orders jo ON dg.job_order_id = jo.id
            LEFT JOIN users u ON dg.reported_by = u.id
            WHERE 1=1
        `;
        const params = [];

        if (job_order_id) {
            query += ` AND dg.job_order_id = ?`;
            params.push(job_order_id);
        }

        if (batch_no) {
            query += ` AND dg.batch_no LIKE ?`;
            params.push(`%${batch_no}%`);
        }

        if (action_taken && action_taken !== 'ALL') {
            query += ` AND dg.action_taken = ?`;
            params.push(action_taken);
        }

        if (from_date) {
            query += ` AND dg.damage_date >= ?`;
            params.push(from_date);
        }

        if (to_date) {
            query += ` AND dg.damage_date <= ?`;
            params.push(to_date);
        }

        if (search) {
            query += ` AND (
                dg.damage_number LIKE ? OR
                dg.jo_number LIKE ? OR
                dg.batch_no LIKE ? OR
                dg.item_description LIKE ? OR
                dg.serial_no LIKE ? OR
                dg.damage_reason LIKE ?
            )`;
            const searchParam = `%${search}%`;
            params.push(searchParam, searchParam, searchParam, searchParam, searchParam, searchParam);
        }

        query += ` ORDER BY dg.damage_date DESC, dg.id DESC`;

        const [rows] = await db.query(query, params);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching damaged goods:", error);
        res.status(500).json({ error: "Failed to fetch damaged goods" });
    }
};

// Summary metrics for damaged goods
exports.getStats = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                COUNT(*) as total_entries,
                COALESCE(SUM(damaged_qty), 0) as total_damaged_qty,
                COALESCE(SUM(damaged_weight), 0) as total_damaged_weight,
                COUNT(CASE WHEN action_taken = 'Quarantine' THEN 1 END) as quarantined_count,
                COUNT(CASE WHEN action_taken = 'Rework' THEN 1 END) as rework_count,
                COUNT(CASE WHEN action_taken = 'Scrapped' THEN 1 END) as scrapped_count,
                COUNT(CASE WHEN action_taken = 'Downgraded' THEN 1 END) as downgraded_count
            FROM production_damaged_goods
        `);

        const [topReasons] = await db.query(`
            SELECT damage_reason, COUNT(*) as count, SUM(damaged_qty) as total_qty
            FROM production_damaged_goods
            GROUP BY damage_reason
            ORDER BY count DESC
            LIMIT 5
        `);

        res.status(200).json({
            summary: stats[0] || {},
            topReasons
        });
    } catch (error) {
        console.error("Error fetching damaged goods stats:", error);
        res.status(500).json({ error: "Failed to fetch damaged goods statistics" });
    }
};

// Helper: Get Job Orders with associated batches and finished item details
exports.getJobOrdersAndBatches = async (req, res) => {
    try {
        const [jobOrders] = await db.query(`
            SELECT 
                jo.id as job_order_id,
                jo.jo_number,
                jo.demand_source,
                jo.reference_no,
                jo.stock_item_id,
                si.stock_number as item_code,
                si.description as item_description,
                jo.quantity as planned_quantity,
                jo.uom,
                jo.status,
                GROUP_CONCAT(DISTINCT fg.batch_no) as known_batches
            FROM production_job_orders jo
            LEFT JOIN stock_items si ON jo.stock_item_id = si.id
            LEFT JOIN production_fgrns fg ON fg.job_order_id = jo.id
            WHERE jo.deleted_at IS NULL
            GROUP BY jo.id
            ORDER BY jo.id DESC
            LIMIT 100
        `);

        // Format batches array for each JO
        const formatted = jobOrders.map(jo => ({
            ...jo,
            batches: jo.known_batches ? jo.known_batches.split(',').filter(Boolean) : []
        }));

        res.status(200).json(formatted);
    } catch (error) {
        console.error("Error fetching job orders and batches:", error);
        res.status(500).json({ error: "Failed to fetch job orders" });
    }
};

// Get single damaged goods record by ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query(`
            SELECT 
                dg.*,
                w.warehouse_name,
                jo.jo_number as jo_code,
                u.name as reported_by_name
            FROM production_damaged_goods dg
            LEFT JOIN warehouses w ON dg.warehouse_id = w.id
            LEFT JOIN production_job_orders jo ON dg.job_order_id = jo.id
            LEFT JOIN users u ON dg.reported_by = u.id
            WHERE dg.id = ?
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "Damaged goods record not found" });
        }
        res.status(200).json(rows[0]);
    } catch (error) {
        console.error("Error fetching damaged goods record:", error);
        res.status(500).json({ error: "Failed to fetch damaged goods record" });
    }
};

// Create a new damaged goods entry
exports.create = async (req, res) => {
    try {
        const {
            job_order_id,
            jo_number,
            batch_no,
            item_id,
            item_description,
            serial_no,
            damaged_qty,
            damaged_weight,
            uom,
            damage_reason,
            action_taken,
            warehouse_id,
            damage_date,
            remarks
        } = req.body;

        const userId = req.user ? req.user.id : null;

        // User requirement: for damaged goods user should enter which job order and which batch in the production
        if (!jo_number && !job_order_id) {
            return res.status(400).json({ error: "Job Order is required." });
        }

        if (!batch_no || !batch_no.trim()) {
            return res.status(400).json({ error: "Production batch number is required." });
        }

        const parsedQty = parseFloat(damaged_qty);
        if (isNaN(parsedQty) || parsedQty <= 0) {
            return res.status(400).json({ error: "Damaged quantity must be greater than 0." });
        }

        if (!damage_reason || !damage_reason.trim()) {
            return res.status(400).json({ error: "Damage reason is required." });
        }

        let resolvedJoNumber = jo_number;
        let resolvedItemDesc = item_description;
        let resolvedItemId = item_id;

        if (job_order_id && (!resolvedJoNumber || !resolvedItemDesc)) {
            const [joRows] = await db.query(`
                SELECT jo.jo_number, jo.stock_item_id, si.description as item_desc
                FROM production_job_orders jo
                LEFT JOIN stock_items si ON jo.stock_item_id = si.id
                WHERE jo.id = ?
            `, [job_order_id]);

            if (joRows.length > 0) {
                resolvedJoNumber = resolvedJoNumber || joRows[0].jo_number;
                resolvedItemId = resolvedItemId || joRows[0].stock_item_id;
                resolvedItemDesc = resolvedItemDesc || joRows[0].item_desc;
            }
        }

        const damagedRecord = await damagedGoodsModel.create({
            job_order_id: job_order_id || null,
            jo_number: resolvedJoNumber || 'N/A',
            batch_no: batch_no.trim(),
            item_id: resolvedItemId || null,
            item_description: resolvedItemDesc || 'Finished Goods Product',
            serial_no: serial_no || null,
            damaged_qty: parsedQty,
            damaged_weight: damaged_weight ? parseFloat(damaged_weight) : null,
            uom: uom || 'Pcs',
            damage_reason: damage_reason.trim(),
            action_taken: action_taken || 'Quarantine',
            warehouse_id: (warehouse_id && warehouse_id !== '') ? warehouse_id : null,
            damage_date: damage_date || new Date().toISOString().slice(0, 10),
            reported_by: userId,
            remarks: remarks || ''
        });

        res.status(201).json({
            message: "Damaged goods record registered successfully",
            damagedGood: damagedRecord
        });
    } catch (error) {
        console.error("Error recording damaged goods:", error);
        res.status(500).json({ error: error.message || "Failed to record damaged goods" });
    }
};

// Update damaged goods record
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            batch_no,
            serial_no,
            damaged_qty,
            damaged_weight,
            uom,
            damage_reason,
            action_taken,
            warehouse_id,
            damage_date,
            remarks
        } = req.body;

        const parsedQty = parseFloat(damaged_qty);
        if (isNaN(parsedQty) || parsedQty <= 0) {
            return res.status(400).json({ error: "Damaged quantity must be greater than 0." });
        }

        await damagedGoodsModel.update(id, {
            batch_no: batch_no ? batch_no.trim() : undefined,
            serial_no: serial_no || null,
            damaged_qty: parsedQty,
            damaged_weight: damaged_weight ? parseFloat(damaged_weight) : null,
            uom: uom || 'Pcs',
            damage_reason: damage_reason ? damage_reason.trim() : undefined,
            action_taken: action_taken || 'Quarantine',
            warehouse_id: warehouse_id || null,
            damage_date: damage_date || new Date().toISOString().slice(0, 10),
            remarks: remarks || ''
        });

        res.status(200).json({ message: "Damaged goods record updated successfully" });
    } catch (error) {
        console.error("Error updating damaged goods record:", error);
        res.status(500).json({ error: "Failed to update damaged goods record" });
    }
};

// Delete damaged goods record
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        await damagedGoodsModel.delete(id);
        res.status(200).json({ message: "Damaged goods record deleted successfully" });
    } catch (error) {
        console.error("Error deleting damaged goods record:", error);
        res.status(500).json({ error: "Failed to delete damaged goods record" });
    }
};
