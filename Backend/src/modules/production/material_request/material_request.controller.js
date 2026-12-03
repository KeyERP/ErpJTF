const materialRequestModel = require("./material_request.model");
const materialRequestItemsModel = require("./material_request_items.model");
const db = require("../../../config/db");

exports.createMaterialRequest = async (req, res) => {
    try {
        const { job_order_id, forecast_request_id, items, remarks } = req.body;
        const userId = req.user ? req.user.id : null;

        // Create Header
        const mr = await materialRequestModel.create({
            job_order_id: job_order_id || null,
            status: 'Draft',
            remarks,
            created_by: userId
        });

        // Create Items
        if (items && items.length > 0) {
            for (const item of items) {
                await materialRequestItemsModel.create({
                    mr_id: mr.id,
                    stock_item_id: item.stock_item_id,
                    description: item.description,
                    uom: item.uom,
                    quantity: item.quantity,
                    weight: item.weight,
                    serial_no: item.serial_no,
                    lot_no: item.lot_no
                });
            }
        }

        // Link with forecast request if creating from forecast demand
        if (forecast_request_id) {
            await db.query(
                "UPDATE forecast_requests SET linked_document_id = ?, linked_document_type = 'Material Request' WHERE id = ?",
                [mr.id, forecast_request_id]
            );
        }

        res.status(201).json({ message: "Material Request created successfully", mrId: mr.id, mr_number: mr.mr_number });
    } catch (error) {
        console.error("Error creating Material Request:", error);
        res.status(500).json({ error: "Failed to create Material Request" });
    }
};

exports.getAllMaterialRequests = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT mr.*, jo.jo_number 
            FROM production_material_requests mr
            LEFT JOIN production_job_orders jo ON mr.job_order_id = jo.id
            WHERE mr.is_active = 1
            ORDER BY mr.created_at DESC
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching Material Requests:", error);
        res.status(500).json({ error: "Failed to fetch Material Requests" });
    }
};

exports.getMaterialRequestById = async (req, res) => {
    try {
        const { id } = req.params;
        const [mrRows] = await db.query(`
            SELECT mr.*, jo.jo_number 
            FROM production_material_requests mr
            LEFT JOIN production_job_orders jo ON mr.job_order_id = jo.id
            WHERE mr.id = ? AND mr.is_active = 1
        `, [id]);

        if (mrRows.length === 0) return res.status(404).json({ error: "Material Request not found" });

        const [itemRows] = await db.query(`
            SELECT mri.*, si.description as item_name, si.stock_number 
            FROM production_material_request_items mri
            LEFT JOIN stock_items si ON mri.stock_item_id = si.id
            WHERE mri.mr_id = ?
        `, [id]);

        mrRows[0].items = itemRows;
        res.status(200).json(mrRows[0]);
    } catch (error) {
        console.error("Error fetching Material Request:", error);
        res.status(500).json({ error: "Failed to fetch Material Request" });
    }
};
