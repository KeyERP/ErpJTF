const scrapModel = require("./scrap.model");
const db = require("../../../config/db");

// Get all scrap records with filters
exports.getAll = async (req, res) => {
    try {
        const { source_type, search, from_date, to_date } = req.query;
        let query = `
            SELECT 
                s.*,
                w.warehouse_name,
                sc.conversion_number as sc_code,
                sc.source_original_serial as mother_coil_serial,
                sc.source_weight as mother_coil_weight,
                jo.jo_number as jo_code,
                u.name as recorded_by_name
            FROM production_scraps s
            LEFT JOIN warehouses w ON s.warehouse_id = w.id
            LEFT JOIN stock_conversions sc ON s.stock_conversion_id = sc.id
            LEFT JOIN production_job_orders jo ON s.job_order_id = jo.id
            LEFT JOIN users u ON s.recorded_by = u.id
            WHERE 1=1
        `;
        const params = [];

        if (source_type && source_type !== 'ALL') {
            query += ` AND s.source_type = ?`;
            params.push(source_type);
        }

        if (from_date) {
            query += ` AND s.scrap_date >= ?`;
            params.push(from_date);
        }

        if (to_date) {
            query += ` AND s.scrap_date <= ?`;
            params.push(to_date);
        }

        if (search) {
            query += ` AND (
                s.scrap_number LIKE ? OR
                s.conversion_number LIKE ? OR
                s.jo_number LIKE ? OR
                s.batch_no LIKE ? OR
                s.source_reference LIKE ? OR
                s.item_description LIKE ? OR
                s.scrap_type LIKE ?
            )`;
            const searchParam = `%${search}%`;
            params.push(searchParam, searchParam, searchParam, searchParam, searchParam, searchParam, searchParam);
        }

        query += ` ORDER BY s.scrap_date DESC, s.id DESC`;

        const [rows] = await db.query(query, params);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching scrap records:", error);
        res.status(500).json({ error: "Failed to fetch scrap records" });
    }
};

// Summary metrics for scraps
exports.getStats = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                COUNT(*) as total_entries,
                COALESCE(SUM(scrap_weight), 0) as total_scrap_weight,
                COALESCE(SUM(CASE WHEN source_type = 'STOCK_CONVERSION' THEN scrap_weight ELSE 0 END), 0) as slitting_scrap_weight,
                COALESCE(SUM(CASE WHEN source_type = 'PRODUCTION' THEN scrap_weight ELSE 0 END), 0) as production_scrap_weight,
                COUNT(CASE WHEN source_type = 'STOCK_CONVERSION' THEN 1 END) as slitting_entries_count,
                COUNT(CASE WHEN source_type = 'PRODUCTION' THEN 1 END) as production_entries_count
            FROM production_scraps
        `);
        res.status(200).json(stats[0] || {});
    } catch (error) {
        console.error("Error fetching scrap stats:", error);
        res.status(500).json({ error: "Failed to fetch scrap statistics" });
    }
};

// Available stock conversions for fast selection in Scrap Entry form
exports.getAvailableConversions = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                sc.id,
                sc.conversion_number,
                sc.conversion_date,
                sc.source_item_id,
                sc.source_stock_number,
                sc.source_description,
                sc.source_uom,
                sc.source_weight,
                sc.source_original_serial,
                sc.source_transformed_serial,
                sc.source_lot_number,
                sc.total_output_weight,
                sc.scrap_weight as registered_scrap_weight,
                COALESCE(SUM(ps.scrap_weight), 0) as logged_scrap_weight,
                w.warehouse_name
            FROM stock_conversions sc
            LEFT JOIN warehouses w ON sc.warehouse_id = w.id
            LEFT JOIN production_scraps ps ON ps.stock_conversion_id = sc.id
            GROUP BY sc.id
            ORDER BY sc.id DESC
            LIMIT 100
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching available conversions for scraps:", error);
        res.status(500).json({ error: "Failed to fetch stock conversions" });
    }
};

// Get single scrap record by ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query(`
            SELECT 
                s.*,
                w.warehouse_name,
                sc.conversion_number as sc_code,
                sc.source_original_serial as mother_coil_serial,
                jo.jo_number as jo_code
            FROM production_scraps s
            LEFT JOIN warehouses w ON s.warehouse_id = w.id
            LEFT JOIN stock_conversions sc ON s.stock_conversion_id = sc.id
            LEFT JOIN production_job_orders jo ON s.job_order_id = jo.id
            WHERE s.id = ?
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ error: "Scrap record not found" });
        }
        res.status(200).json(rows[0]);
    } catch (error) {
        console.error("Error fetching scrap record:", error);
        res.status(500).json({ error: "Failed to fetch scrap record" });
    }
};

// Create a new scrap entry
exports.create = async (req, res) => {
    try {
        const {
            source_type, // 'STOCK_CONVERSION' or 'PRODUCTION'
            stock_conversion_id,
            conversion_number,
            job_order_id,
            jo_number,
            batch_no,
            source_reference,
            item_id,
            item_description,
            scrap_type,
            scrap_weight,
            uom,
            warehouse_id,
            scrap_date,
            disposition,
            remarks
        } = req.body;

        const userId = req.user ? req.user.id : null;

        if (!source_type) {
            return res.status(400).json({ error: "Source type ('STOCK_CONVERSION' or 'PRODUCTION') is required." });
        }

        const parsedWeight = parseFloat(scrap_weight);
        if (isNaN(parsedWeight) || parsedWeight <= 0) {
            return res.status(400).json({ error: "Valid scrap weight greater than 0 is required." });
        }

        let resolvedConversionNo = conversion_number || null;
        let resolvedItemDesc = item_description || null;
        let resolvedItemId = item_id || null;

        // If stock conversion is selected, enrich with conversion info
        if (source_type === 'STOCK_CONVERSION' && stock_conversion_id) {
            const [scRows] = await db.query(`
                SELECT conversion_number, source_description, source_item_id, source_original_serial
                FROM stock_conversions WHERE id = ?
            `, [stock_conversion_id]);

            if (scRows.length > 0) {
                resolvedConversionNo = resolvedConversionNo || scRows[0].conversion_number;
                resolvedItemDesc = resolvedItemDesc || scRows[0].source_description;
                resolvedItemId = resolvedItemId || scRows[0].source_item_id;
            }
        }

        let resolvedJoNumber = jo_number || null;
        if (source_type === 'PRODUCTION' && job_order_id) {
            const [joRows] = await db.query(`
                SELECT jo_number, stock_item_id, (SELECT description FROM stock_items WHERE id = production_job_orders.stock_item_id) as item_desc
                FROM production_job_orders WHERE id = ?
            `, [job_order_id]);

            if (joRows.length > 0) {
                resolvedJoNumber = resolvedJoNumber || joRows[0].jo_number;
                resolvedItemId = resolvedItemId || joRows[0].stock_item_id;
                resolvedItemDesc = resolvedItemDesc || joRows[0].item_desc;
            }
        }

        const scrapRecord = await scrapModel.create({
            source_type,
            stock_conversion_id: stock_conversion_id || null,
            conversion_number: resolvedConversionNo,
            job_order_id: job_order_id || null,
            jo_number: resolvedJoNumber,
            batch_no: batch_no || null,
            source_reference: source_reference || null,
            item_id: resolvedItemId,
            item_description: resolvedItemDesc || 'Steel Coil / Pipe Scrap',
            scrap_type: scrap_type || (source_type === 'STOCK_CONVERSION' ? 'Side Trimming' : 'Production Rejection Scrap'),
            scrap_weight: parsedWeight,
            uom: uom || 'Kg',
            warehouse_id: (warehouse_id && warehouse_id !== '') ? warehouse_id : null,
            scrap_date: scrap_date || new Date().toISOString().slice(0, 10),
            disposition: disposition || 'Recycle / Resell',
            recorded_by: userId,
            remarks: remarks || ''
        });

        // Optionally update stock_conversion's scrap_weight if not updated
        if (source_type === 'STOCK_CONVERSION' && stock_conversion_id) {
            try {
                await db.query(`
                    UPDATE stock_conversions 
                    SET scrap_weight = scrap_weight + ? 
                    WHERE id = ? AND scrap_weight = 0
                `, [parsedWeight, stock_conversion_id]);
            } catch (err) {
                console.warn("Could not sync scrap weight with conversion header:", err.message);
            }
        }

        res.status(201).json({
            message: "Scrap entry recorded successfully",
            scrap: scrapRecord
        });
    } catch (error) {
        console.error("Error creating scrap record:", error);
        res.status(500).json({ error: error.message || "Failed to record scrap entry" });
    }
};

// Update existing scrap entry
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            scrap_type,
            scrap_weight,
            uom,
            warehouse_id,
            scrap_date,
            disposition,
            remarks,
            batch_no,
            source_reference
        } = req.body;

        const parsedWeight = parseFloat(scrap_weight);
        if (isNaN(parsedWeight) || parsedWeight <= 0) {
            return res.status(400).json({ error: "Valid scrap weight is required." });
        }

        await scrapModel.update(id, {
            scrap_type,
            scrap_weight: parsedWeight,
            uom: uom || 'Kg',
            warehouse_id: warehouse_id || null,
            scrap_date: scrap_date || new Date().toISOString().slice(0, 10),
            disposition: disposition || 'Recycle / Resell',
            batch_no: batch_no || null,
            source_reference: source_reference || null,
            remarks: remarks || ''
        });

        res.status(200).json({ message: "Scrap record updated successfully" });
    } catch (error) {
        console.error("Error updating scrap record:", error);
        res.status(500).json({ error: "Failed to update scrap record" });
    }
};

// Delete scrap entry
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;
        await scrapModel.delete(id);
        res.status(200).json({ message: "Scrap record deleted successfully" });
    } catch (error) {
        console.error("Error deleting scrap record:", error);
        res.status(500).json({ error: "Failed to delete scrap record" });
    }
};
