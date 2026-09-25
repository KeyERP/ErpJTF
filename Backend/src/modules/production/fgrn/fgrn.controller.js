const fgrnModel = require("./fgrn.model");
const fgrnItemsModel = require("./fgrn_items.model");
const stockTransactionService = require("../../inventory/stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

exports.createFGRN = async (req, res) => {
    try {
        const { iid_id, batch_no, warehouse_id, items, remarks } = req.body;
        const userId = req.user ? req.user.id : null;

        const cleanIidId = (iid_id && iid_id !== '') ? iid_id : null;
        let job_order_id = (req.body.job_order_id && req.body.job_order_id !== '') ? req.body.job_order_id : null;

        // Automatically resolve job_order_id from IID if not passed directly
        if (cleanIidId && !job_order_id) {
            const [iidRows] = await db.query(`
                SELECT iid.job_order_id as iid_jo_id, mr.job_order_id as mr_jo_id 
                FROM production_internal_issues iid
                LEFT JOIN production_material_requests mr ON iid.mr_id = mr.id
                WHERE iid.id = ?
            `, [cleanIidId]);

            if (iidRows.length > 0) {
                job_order_id = iidRows[0].iid_jo_id || iidRows[0].mr_jo_id || null;
            }
        }

        // Create Header
        const fgrn = await fgrnModel.create({
            iid_id: cleanIidId,
            job_order_id,
            batch_no: batch_no || null,
            warehouse_id: (warehouse_id && warehouse_id !== '') ? warehouse_id : null,
            status: 'Received',
            remarks,
            created_by: userId
        });

        // Create Items & Update Stock
        if (items && items.length > 0) {
            for (const item of items) {
                const serialItemsArr = Array.isArray(item.serial_items) && item.serial_items.length > 0 ? item.serial_items : null;
                const serialNoStore = serialItemsArr ? JSON.stringify(serialItemsArr) : (item.serial_no || null);

                await fgrnItemsModel.create({
                    fgrn_id: fgrn.id,
                    stock_item_id: item.stock_item_id,
                    description: item.description,
                    uom: item.uom,
                    quantity_produced: item.quantity_produced,
                    weight: item.weight,
                    serial_no: serialNoStore,
                    lot_no: item.lot_no
                });

                // Update Stock (Add)
                if (serialItemsArr && serialItemsArr.length > 0) {
                    for (const unit of serialItemsArr) {
                        await stockTransactionService.createTransaction({
                            txn_type: 'FGRN',
                            item_id: item.stock_item_id,
                            to_warehouse_id: warehouse_id,
                            quantity: 1,
                            lot_number: unit.lot_no || item.lot_no,
                            serial_number: unit.serial_no,
                            reference_doc_type: 'FGRN',
                            reference_doc_id: fgrn.id,
                            created_by: userId
                        });
                    }
                } else {
                    await stockTransactionService.createTransaction({
                        txn_type: 'FGRN',
                        item_id: item.stock_item_id,
                        to_warehouse_id: warehouse_id,
                        quantity: item.quantity_produced,
                        lot_number: item.lot_no,
                        serial_number: item.serial_no,
                        reference_doc_type: 'FGRN',
                        reference_doc_id: fgrn.id,
                        created_by: userId
                    });
                }
            }
        }

        res.status(201).json({ message: "FGRN created successfully", fgrnId: fgrn.id, fgrn_number: fgrn.fgrn_number });
    } catch (error) {
        console.error("Error creating FGRN:", error);
        res.status(500).json({ error: error.message || "Failed to create FGRN" });
    }
};

exports.getAllFGRNs = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT fg.*, iid.iid_number, mr.mr_number, COALESCE(jo.jo_number, jo2.jo_number) as jo_number 
            FROM production_fgrns fg
            LEFT JOIN production_internal_issues iid ON fg.iid_id = iid.id
            LEFT JOIN production_material_requests mr ON iid.mr_id = mr.id
            LEFT JOIN production_job_orders jo ON fg.job_order_id = jo.id
            LEFT JOIN production_job_orders jo2 ON mr.job_order_id = jo2.id
            ORDER BY fg.created_at DESC
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching FGRNs:", error);
        res.status(500).json({ error: "Failed to fetch FGRNs" });
    }
};

exports.getFGRNById = async (req, res) => {
    try {
        const { id } = req.params;
        const [fgRows] = await db.query(`
            SELECT fg.*, iid.iid_number, mr.mr_number, COALESCE(jo.jo_number, jo2.jo_number) as jo_number 
            FROM production_fgrns fg
            LEFT JOIN production_internal_issues iid ON fg.iid_id = iid.id
            LEFT JOIN production_material_requests mr ON iid.mr_id = mr.id
            LEFT JOIN production_job_orders jo ON fg.job_order_id = jo.id
            LEFT JOIN production_job_orders jo2 ON mr.job_order_id = jo2.id
            WHERE fg.id = ?
        `, [id]);

        if (fgRows.length === 0) return res.status(404).json({ error: "FGRN not found" });

        const [itemRows] = await db.query(`
            SELECT fgi.*, si.description as item_name 
            FROM production_fgrn_items fgi
            LEFT JOIN stock_items si ON fgi.stock_item_id = si.id
            WHERE fgi.fgrn_id = ?
        `, [id]);

        const processedItems = itemRows.map(row => {
            let serialItems = null;
            let displaySerialNo = row.serial_no;
            if (row.serial_no && row.serial_no.trim().startsWith('[')) {
                try {
                    serialItems = JSON.parse(row.serial_no);
                    if (Array.isArray(serialItems) && serialItems.length > 0) {
                        displaySerialNo = `${serialItems.length} Serials (${serialItems[0].serial_no} ... ${serialItems[serialItems.length - 1].serial_no})`;
                    }
                } catch (e) {}
            }
            return {
                ...row,
                serial_no: displaySerialNo,
                serial_items: serialItems
            };
        });

        fgRows[0].items = processedItems;
        res.status(200).json(fgRows[0]);
    } catch (error) {
        console.error("Error fetching FGRN:", error);
        res.status(500).json({ error: "Failed to fetch FGRN" });
    }
};
