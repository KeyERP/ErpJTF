const internalIssueModel = require("./internal_issue.model");
const internalIssueItemsModel = require("./internal_issue_items.model");
const materialRequestItemsModel = require("../material_request/material_request_items.model");
const stockTransactionService = require("../../inventory/stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

exports.createInternalIssue = async (req, res) => {
    try {
        const { mr_id, job_order_id, warehouse_id, issued_date, issued_to, items, remarks } = req.body;
        const userId = req.user ? req.user.id : null;

        // Create Header
        const iid = await internalIssueModel.create({
            mr_id,
            job_order_id,
            warehouse_id,
            issued_date: issued_date || new Date().toISOString().split('T')[0],
            issued_to: issued_to || null,
            status: 'Issued',
            remarks,
            created_by: userId
        });

        // Create Items & Update Stock & Update MR Issued Qty
        if (items && items.length > 0) {
            for (const item of items) {
                const serialItemsArr = Array.isArray(item.serial_items) && item.serial_items.length > 0 ? item.serial_items : null;
                const serialNoStore = serialItemsArr ? JSON.stringify(serialItemsArr) : (item.serial_no || null);

                // 1. Create IID Item
                await internalIssueItemsModel.create({
                    iid_id: iid.id,
                    stock_item_id: item.stock_item_id,
                    description: item.description,
                    uom: item.uom,
                    quantity_issued: item.quantity_issued,
                    weight: item.weight,
                    serial_no: serialNoStore,
                    lot_no: item.lot_no
                });

                // 2. Reduce Stock - Record stock transactions
                if (serialItemsArr && serialItemsArr.length > 0) {
                    for (const unit of serialItemsArr) {
                        await stockTransactionService.createTransaction({
                            txn_type: 'IID',
                            item_id: item.stock_item_id,
                            from_warehouse_id: warehouse_id,
                            quantity: 1,
                            lot_number: unit.lot_no || item.lot_no,
                            serial_number: unit.serial_no,
                            reference_doc_type: 'IID',
                            reference_doc_id: iid.id,
                            created_by: userId
                        });
                    }
                } else {
                    await stockTransactionService.createTransaction({
                        txn_type: 'IID',
                        item_id: item.stock_item_id,
                        from_warehouse_id: warehouse_id,
                        quantity: item.quantity_issued,
                        lot_number: item.lot_no,
                        serial_number: item.serial_no,
                        reference_doc_type: 'IID',
                        reference_doc_id: iid.id,
                        created_by: userId
                    });
                }

                // 3. Update MR Item Issued Quantity
                if (item.mr_item_id) {
                    await db.query(`
                        UPDATE production_material_request_items 
                        SET issued_quantity = issued_quantity + ? 
                        WHERE id = ?
                    `, [item.quantity_issued, item.mr_item_id]);
                }
            }
        }

        res.status(201).json({ message: "Internal Issue created successfully", iidId: iid.id, iid_number: iid.iid_number });
    } catch (error) {
        console.error("Error creating Internal Issue:", error);
        res.status(500).json({ error: error.message || "Failed to create Internal Issue" });
    }
};

exports.getAllInternalIssues = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT iid.*, mr.mr_number, jo.jo_number, w.warehouse_name
            FROM production_internal_issues iid
            LEFT JOIN production_material_requests mr ON iid.mr_id = mr.id
            LEFT JOIN production_job_orders jo ON iid.job_order_id = jo.id
            LEFT JOIN warehouses w ON iid.warehouse_id = w.id
            ORDER BY iid.created_at DESC
        `);
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching Internal Issues:", error);
        res.status(500).json({ error: "Failed to fetch Internal Issues" });
    }
};

exports.getInternalIssueById = async (req, res) => {
    try {
        const { id } = req.params;
        const [iidRows] = await db.query(`
            SELECT iid.*, mr.mr_number, jo.jo_number, w.warehouse_name
            FROM production_internal_issues iid
            LEFT JOIN production_material_requests mr ON iid.mr_id = mr.id
            LEFT JOIN production_job_orders jo ON iid.job_order_id = jo.id
            LEFT JOIN warehouses w ON iid.warehouse_id = w.id
            WHERE iid.id = ?
        `, [id]);

        if (iidRows.length === 0) return res.status(404).json({ error: "Internal Issue not found" });

        const [itemRows] = await db.query(`
            SELECT iii.*, si.description as item_name, si.stock_number
            FROM production_internal_issue_items iii
            LEFT JOIN stock_items si ON iii.stock_item_id = si.id
            WHERE iii.iid_id = ?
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

        iidRows[0].items = processedItems;
        res.status(200).json(iidRows[0]);
    } catch (error) {
        console.error("Error fetching Internal Issue:", error);
        res.status(500).json({ error: "Failed to fetch Internal Issue" });
    }
};
