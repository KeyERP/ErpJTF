const db = require("../../config/db");
const stockTransactionService = require("../inventory/stock_transaction/stock_transaction.service");

// 1. Warehouse setup and layout generation
exports.createWarehouse = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const {
            warehouse_code,
            warehouse_name,
            description,
            w_code,
            warehouse_floor_area,
            warehouse_layout,
            no_of_bays,
            no_of_rows,
            no_of_racks,
            no_of_shelves
        } = req.body;

        const userId = req.user ? req.user.id : null;

        if (!w_code || w_code.length !== 2) {
            throw new Error("Warehouse code (W-code) prefix must be exactly 2 characters.");
        }

        // Check if w_code already exists
        const [existingW] = await connection.query(
            "SELECT id FROM warehouses WHERE w_code = ? AND deleted_at IS NULL LIMIT 1",
            [w_code]
        );
        if (existingW.length > 0) {
            throw new Error(`Warehouse prefix (W-code) "${w_code}" is already in use.`);
        }

        // Insert warehouse
        const [wResult] = await connection.query(`
            INSERT INTO warehouses (
                warehouse_code, warehouse_name, description, w_code, 
                warehouse_floor_area, warehouse_layout, no_of_bays, 
                no_of_rows, no_of_racks, no_of_shelves, created_by, updated_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            warehouse_code, warehouse_name, description, w_code,
            warehouse_floor_area || 0, warehouse_layout || 'Grid Layout',
            no_of_bays || 0, no_of_rows || 0, no_of_racks || 0, no_of_shelves || 0,
            userId, userId
        ]);

        const warehouseId = wResult.insertId;

        // Automatically generate 10-digit location codes dynamically
        const bays = parseInt(no_of_bays) || 0;
        const rows = parseInt(no_of_rows) || 0;
        const racks = parseInt(no_of_racks) || 0;
        const shelves = parseInt(no_of_shelves) || 0;

        console.log(`Generating layout locations for Warehouse ${warehouseId}: ${bays}x${rows}x${racks}x${shelves}`);

        for (let b = 1; b <= bays; b++) {
            const bayCode = String(b).padStart(2, '0');
            for (let r = 1; r <= rows; r++) {
                const rowCode = String(r).padStart(2, '0');
                for (let k = 1; k <= racks; k++) {
                    const rackCode = String(k).padStart(2, '0');
                    for (let s = 1; s <= shelves; s++) {
                        const shelfCode = String(s).padStart(2, '0');

                        const locationCode = `${w_code}${bayCode}${rowCode}${rackCode}${shelfCode}`;
                        const locationName = `W${w_code}-Bay${bayCode}-Row${rowCode}-Rack${rackCode}-Shelf${shelfCode}`;

                        await connection.query(`
                            INSERT INTO locations (
                                warehouse_id, location_code, location_name, 
                                bay_code, row_code, rack_code, shelf_code, is_active
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
                        `, [warehouseId, locationCode, locationName, bayCode, rowCode, rackCode, shelfCode]);
                    }
                }
            }
        }

        await connection.commit();
        res.status(201).json({ success: true, message: "Warehouse and locations generated successfully", warehouseId });
    } catch (error) {
        await connection.rollback();
        console.error("Error creating warehouse:", error);
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

exports.getWarehouseLayout = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Get warehouse details
        const [wRows] = await db.query("SELECT * FROM warehouses WHERE id = ? AND deleted_at IS NULL", [id]);
        if (wRows.length === 0) {
            return res.status(404).json({ success: false, message: "Warehouse not found" });
        }
        const warehouse = wRows[0];

        // 2. Get all locations
        const [locs] = await db.query(
            "SELECT * FROM locations WHERE warehouse_id = ? AND is_active = 1 ORDER BY location_code ASC",
            [id]
        );

        // 3. Get all stock balances in this warehouse
        const [balances] = await db.query(`
            SELECT sb.*, si.stock_number, si.description as item_name, si.unit
            FROM stock_balances sb
            JOIN stock_items si ON sb.item_id = si.id
            WHERE sb.warehouse_id = ? AND sb.qty_on_hand > 0 AND sb.is_active = 1
        `, [id]);

        // Map stock balances to their respective locations
        const locMap = {};
        locs.forEach(loc => {
            locMap[loc.id] = {
                ...loc,
                items: []
            };
        });

        const generalLocKey = `general-${id}`;

        balances.forEach(bal => {
            const intQty = Math.round(parseFloat(bal.qty_on_hand || 0));
            if (bal.location_id && locMap[bal.location_id]) {
                locMap[bal.location_id].items.push({
                    item_id: bal.item_id,
                    stock_number: bal.stock_number,
                    item_name: bal.item_name,
                    unit: bal.unit,
                    qty_on_hand: intQty,
                    lot_number: bal.lot_number,
                    serial_number: bal.serial_number
                });
            } else {
                if (!locMap[generalLocKey]) {
                    locMap[generalLocKey] = {
                        id: generalLocKey,
                        warehouse_id: Number(id),
                        location_code: 'MAIN-FLOOR',
                        location_name: 'Main Receiving & Floor Storage',
                        bay_code: 'FLOOR',
                        row_code: '01',
                        rack_code: '01',
                        shelf_code: '01',
                        items: []
                    };
                }
                locMap[generalLocKey].items.push({
                    item_id: bal.item_id,
                    stock_number: bal.stock_number,
                    item_name: bal.item_name,
                    unit: bal.unit,
                    qty_on_hand: intQty,
                    lot_number: bal.lot_number,
                    serial_number: bal.serial_number
                });
            }
        });

        res.json({
            success: true,
            data: {
                warehouse,
                locations: Object.values(locMap)
            }
        });
    } catch (error) {
        console.error("Error getting warehouse layout:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// 2. Goods Receiving (GRN) with WMS locations
exports.receiveGoods = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { warehouse_id, supplier_id, grn_date, po_number, items } = req.body;
        const userId = req.user ? req.user.id : null;

        if (!warehouse_id || !supplier_id || !items || items.length === 0) {
            throw new Error("Missing required receiving fields.");
        }

        if (items.length > 9) {
            throw new Error("A maximum of 9 items are allowed per GRN.");
        }

        // Generate WGRN number
        const grnNumber = `WGRN-${Date.now().toString().slice(-6)}`;

        // Insert into grn_header
        const [headerRes] = await connection.query(`
            INSERT INTO grn_header (grn_number, supplier_id, warehouse_id, po_number, grn_date, status, created_by, updated_by)
            VALUES (?, ?, ?, ?, ?, 2, ?, ?)
        `, [grnNumber, supplier_id, warehouse_id, po_number || '', grn_date, userId, userId]);

        const grnId = headerRes.insertId;

        // Process items
        for (const item of items) {
            const { item_id, quantity, uom, location_id, lot_number, serial_number, unit_price } = item;

            if (!item_id || !quantity || !location_id) {
                throw new Error("Item ID, Quantity, and Location Code are required for all receiving items.");
            }

            const totalPrice = (parseFloat(quantity) || 0) * (parseFloat(unit_price) || 0);

            // Insert into grn_items
            await connection.query(`
                INSERT INTO grn_items (grn_id, item_id, quantity, uom, unit_price, total_price, lot_number, serial_number, location_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [grnId, item_id, quantity, uom, unit_price || 0, totalPrice, lot_number || '', serial_number || '', location_id]);

            // Add Stock Transaction & Update Stock Balances
            await stockTransactionService.createTransaction({
                txn_type: 'GRN',
                item_id,
                to_warehouse_id: warehouse_id,
                to_location_id: location_id,
                quantity,
                lot_number: lot_number || null,
                serial_number: serial_number || null,
                reference_doc_type: 'GRN',
                reference_doc_id: grnId,
                created_by: userId
            }, { connection });
        }

        await connection.commit();
        res.json({ success: true, message: `Goods received successfully with reference: ${grnNumber}`, docNumber: grnNumber });
    } catch (error) {
        await connection.rollback();
        console.error("Error receiving goods:", error);
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

// 3. Goods Issuing with WMS locations
exports.issueGoods = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { warehouse_id, issue_date, request_number, issue_type, to_department_id, to_customer_id, items } = req.body;
        const userId = req.user ? req.user.id : null;

        if (!warehouse_id || !items || items.length === 0) {
            throw new Error("Missing required issuing fields.");
        }

        // Generate WISS number
        const issueNumber = `WISS-${Date.now().toString().slice(-6)}`;

        // Insert into inventory_issues
        const [headerRes] = await connection.query(`
            INSERT INTO inventory_issues (issue_number, request_number, issue_date, warehouse_id, to_department_id, to_customer_id, issue_type, status, created_by, updated_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, 2, ?, ?)
        `, [
            issueNumber, request_number || '', issue_date, warehouse_id,
            to_department_id || null, to_customer_id || null, issue_type || 'INTERNAL',
            userId, userId
        ]);

        const issueId = headerRes.insertId;

        // Process items
        for (const item of items) {
            const { item_id, quantity, uom, location_id, lot_number, serial_number } = item;

            if (!item_id || !quantity || !location_id) {
                throw new Error("Item ID, Quantity, and Location Code are required for all issuing items.");
            }

            // Insert into inventory_issue_items
            await connection.query(`
                INSERT INTO inventory_issue_items (issue_id, item_id, quantity, uom, lot_number, serial_number, location_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [issueId, item_id, quantity, uom, lot_number || '', serial_number || '', location_id]);

            // Add Stock Transaction (subtraction) & Update Stock Balances
            await stockTransactionService.createTransaction({
                txn_type: 'ISSUE',
                item_id,
                from_warehouse_id: warehouse_id,
                from_location_id: location_id,
                quantity,
                lot_number: lot_number || null,
                serial_number: serial_number || null,
                reference_doc_type: 'ISSUE',
                reference_doc_id: issueId,
                created_by: userId
            }, { connection });
        }

        await connection.commit();
        res.json({ success: true, message: `Goods issued successfully with reference: ${issueNumber}`, docNumber: issueNumber });
    } catch (error) {
        await connection.rollback();
        console.error("Error issuing goods:", error);
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

// 4. Unified WMS Inventory Control processing
exports.processControl = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { type, warehouse_id, reason_code, items } = req.body;
        const userId = req.user ? req.user.id : null;

        if (!type || !warehouse_id || !items || items.length === 0) {
            throw new Error("Missing required WMS control fields.");
        }

        const timestamp = Date.now().toString().slice(-6);
        let docNumber = '';
        let txnType = '';

        if (type === 'location_change') {
            docNumber = `WMOV-${timestamp}`;
            txnType = 'TRANSFER';
        } else if (type === 'adjustment') {
            docNumber = `WADJ-${timestamp}`;
            txnType = 'ADJUSTMENT';
        } else if (type === 'return_supplier') {
            docNumber = `WRET-${timestamp}`;
            txnType = 'RETURN';
        } else if (type === 'loan_received') {
            docNumber = `WLNR-${timestamp}`;
            txnType = 'LOAN_RECEIVE';
        } else if (type === 'loan_issued') {
            docNumber = `WLNI-${timestamp}`;
            txnType = 'LOAN_ISSUE';
        } else if (type === 'disposal') {
            docNumber = `WDIS-${timestamp}`;
            txnType = 'DISPOSAL';
        } else {
            throw new Error(`Unsupported WMS control operation: ${type}`);
        }

        // For adjustments, we also record in standard stock_adjustments table
        let adjId = null;
        if (type === 'adjustment') {
            const [adjRes] = await connection.query(`
                INSERT INTO stock_adjustments (adjustment_number, warehouse_id, reason_code, status, created_by, approved_by)
                VALUES (?, ?, ?, 2, ?, ?)
            `, [docNumber, warehouse_id, reason_code || 'WMS Adjust', userId, userId]);
            adjId = adjRes.insertId;
        }

        // Process WMS items
        for (const item of items) {
            const { item_id, quantity, uom, from_location_id, to_location_id, location_id, lot_number, serial_number } = item;

            if (!item_id || !quantity) {
                throw new Error("Item ID and Quantity are required.");
            }

            const qty = parseFloat(quantity);

            if (type === 'location_change') {
                if (!from_location_id || !to_location_id) {
                    throw new Error("Source location and Destination location are required for Location Change.");
                }

                // Move transaction
                await stockTransactionService.createTransaction({
                    txn_type: 'TRANSFER',
                    item_id,
                    from_warehouse_id: warehouse_id,
                    from_location_id,
                    to_warehouse_id: warehouse_id,
                    to_location_id,
                    quantity: qty,
                    lot_number: lot_number || null,
                    serial_number: serial_number || null,
                    reference_doc_type: 'WMS_TRANSFER',
                    reference_doc_id: 0,
                    created_by: userId
                }, { connection });

            } else if (type === 'adjustment') {
                if (!location_id) throw new Error("Location ID is required for Adjustment.");

                // Save to adjustment items
                await connection.query(`
                    INSERT INTO stock_adjustment_items (adjustment_id, item_id, quantity, uom, location_id, lot_number, serial_number)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `, [adjId, item_id, qty, uom || 'PCS', location_id, lot_number || '', serial_number || '']);

                const isAddition = qty > 0;
                await stockTransactionService.createTransaction({
                    txn_type: 'ADJUSTMENT',
                    item_id,
                    from_warehouse_id: isAddition ? null : warehouse_id,
                    from_location_id: isAddition ? null : location_id,
                    to_warehouse_id: isAddition ? warehouse_id : null,
                    to_location_id: isAddition ? location_id : null,
                    quantity: Math.abs(qty),
                    lot_number: lot_number || null,
                    serial_number: serial_number || null,
                    reference_doc_type: 'ADJUSTMENT',
                    reference_doc_id: adjId,
                    created_by: userId
                }, { connection });

            } else if (type === 'return_supplier') {
                if (!location_id) throw new Error("Location ID is required for Supplier Return.");

                // Subtract from location
                await stockTransactionService.createTransaction({
                    txn_type: 'RETURN',
                    item_id,
                    from_warehouse_id: warehouse_id,
                    from_location_id: location_id,
                    quantity: qty,
                    lot_number: lot_number || null,
                    serial_number: serial_number || null,
                    reference_doc_type: 'SUPPLIER_RETURN',
                    reference_doc_id: 0,
                    created_by: userId
                }, { connection });

            } else if (type === 'loan_received') {
                if (!location_id) throw new Error("Location ID is required for Loan Receive.");

                // Add to location
                await stockTransactionService.createTransaction({
                    txn_type: 'LOAN_RECEIVE',
                    item_id,
                    to_warehouse_id: warehouse_id,
                    to_location_id: location_id,
                    quantity: qty,
                    lot_number: lot_number || null,
                    serial_number: serial_number || null,
                    reference_doc_type: 'LOAN_RECEIVED',
                    reference_doc_id: 0,
                    created_by: userId
                }, { connection });

            } else if (type === 'loan_issued') {
                if (!location_id) throw new Error("Location ID is required for Loan Issue.");

                // Subtract from location
                await stockTransactionService.createTransaction({
                    txn_type: 'LOAN_ISSUE',
                    item_id,
                    from_warehouse_id: warehouse_id,
                    from_location_id: location_id,
                    quantity: qty,
                    lot_number: lot_number || null,
                    serial_number: serial_number || null,
                    reference_doc_type: 'LOAN_ISSUED',
                    reference_doc_id: 0,
                    created_by: userId
                }, { connection });

            } else if (type === 'disposal') {
                if (!location_id) throw new Error("Location ID is required for Disposal.");

                // Subtract from location
                await stockTransactionService.createTransaction({
                    txn_type: 'DISPOSAL',
                    item_id,
                    from_warehouse_id: warehouse_id,
                    from_location_id: location_id,
                    quantity: qty,
                    lot_number: lot_number || null,
                    serial_number: serial_number || null,
                    reference_doc_type: 'DISPOSAL',
                    reference_doc_id: 0,
                    created_by: userId
                }, { connection });
            }
        }

        await connection.commit();
        res.json({ success: true, message: `Operation ${type} successfully recorded: ${docNumber}`, docNumber });
    } catch (error) {
        await connection.rollback();
        console.error("WMS control error:", error);
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

// 5. WMS detailed report transactions listing
exports.getTransactions = async (req, res) => {
    try {
        const { stock_number, txn_type, start_date, end_date } = req.query;

        let query = `
            SELECT st.*, si.stock_number, si.description as item_name, si.unit,
                   fl.location_code as from_location_code, fl.location_name as from_location_name,
                   tl.location_code as to_location_code, tl.location_name as to_location_name,
                   fw.warehouse_name as from_warehouse_name, tw.warehouse_name as to_warehouse_name
            FROM stock_transactions st
            JOIN stock_items si ON st.item_id = si.id
            LEFT JOIN locations fl ON st.from_location_id = fl.id
            LEFT JOIN locations tl ON st.to_location_id = tl.id
            LEFT JOIN warehouses fw ON st.from_warehouse_id = fw.id
            LEFT JOIN warehouses tw ON st.to_warehouse_id = tw.id
            WHERE st.is_active = 1
        `;
        const params = [];

        if (stock_number) {
            query += " AND si.stock_number = ?";
            params.push(stock_number);
        }

        if (txn_type) {
            query += " AND st.txn_type = ?";
            params.push(txn_type);
        }

        if (start_date) {
            query += " AND DATE(st.txn_date) >= ?";
            params.push(start_date);
        }

        if (end_date) {
            query += " AND DATE(st.txn_date) <= ?";
            params.push(end_date);
        }

        query += " ORDER BY st.txn_date DESC";

        const [rows] = await db.query(query, params);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("Error getting transactions:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// 6. WMS stock balances grouped by item and detailed by location
exports.getBalances = async (req, res) => {
    try {
        const { item_id, location_id } = req.query;

        let isAgent = req.user?.role?.toLowerCase() === 'agent';
        let agentId = req.user?.agent_id;
        if (!isAgent && req.user?.id) {
            const [agt] = await db.query("SELECT id FROM agents WHERE user_id = ? AND deleted_at IS NULL LIMIT 1", [req.user.id]);
            if (agt.length > 0) {
                isAgent = true;
                agentId = agt[0].id;
            }
        }

        let agentFilter = "";
        const agentParams = [];
        if (isAgent) {
            const targetUserId = req.user?.id || 0;
            const targetAgentId = agentId || 0;
            agentFilter = ` AND sb.warehouse_id IN (
                SELECT aw.warehouse_id 
                FROM agent_warehouses aw 
                JOIN warehouses w ON aw.warehouse_id = w.id 
                WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                  AND LOWER(w.warehouse_code) != 'rtwh' 
                  AND LOWER(w.warehouse_name) != 'retail warehouse'
            )`;
            agentParams.push(targetAgentId, targetUserId);
        }

        if (item_id) {
            // Detailed locations breakdown for a single item
            const query = `
                SELECT sb.*, si.stock_number, si.description as item_name, si.unit,
                       si.cost_price as unit_price,
                       si.minimum_qty, si.maximum_qty,
                        COALESCE(l.location_code, 'MAIN-FLOOR') as location_code, 
                        COALESCE(l.location_name, 'Main Receiving & Floor Storage') as location_name, 
                        COALESCE(w.warehouse_name, 'Warehouse') as warehouse_name
                FROM stock_balances sb
                JOIN stock_items si ON sb.item_id = si.id
                LEFT JOIN locations l ON sb.location_id = l.id
                LEFT JOIN warehouses w ON sb.warehouse_id = w.id
                WHERE sb.item_id = ? AND sb.qty_on_hand > 0 AND (sb.is_active = 1 OR sb.is_active IS NULL)
                ${agentFilter}
            `;
            const [rows] = await db.query(query, [item_id, ...agentParams]);
            return res.json({ success: true, data: rows });
        }

        if (location_id) {
            // Detailed items breakdown for a single location
            const query = `
                SELECT sb.*, si.stock_number, si.description as item_name, si.unit,
                       si.cost_price as unit_price,
                       si.minimum_qty, si.maximum_qty,
                       l.location_code, l.location_name, w.warehouse_name
                FROM stock_balances sb
                JOIN stock_items si ON sb.item_id = si.id
                LEFT JOIN locations l ON sb.location_id = l.id
                LEFT JOIN warehouses w ON sb.warehouse_id = w.id
                WHERE sb.location_id = ? AND sb.qty_on_hand > 0 AND sb.is_active = 1
                ${agentFilter}
            `;
            const [rows] = await db.query(query, [location_id, ...agentParams]);
            return res.json({ success: true, data: rows });
        }

        // Summary of items overall balances
        const query = `
            SELECT sb.item_id, si.stock_number, si.description as item_name, si.unit,
                   SUM(sb.qty_on_hand) as total_qty_on_hand
            FROM stock_balances sb
            JOIN stock_items si ON sb.item_id = si.id
            WHERE sb.qty_on_hand > 0 AND sb.is_active = 1
            ${agentFilter}
            GROUP BY sb.item_id, si.stock_number, si.description, si.unit
        `;
        const [rows] = await db.query(query, agentParams);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error("Error getting balances:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
