const transferModel = require("./transfer.model");
const transferItemsModel = require("./transfer_items.model");
const stockTransactionService = require("../stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

/**
 * Validate that the source warehouse has sufficient available stock for the requested items.
 * @param {number|string} fromWarehouseId 
 * @param {Array} items - Array of { item_id, quantity }
 * @param {Object} [connection]
 * @returns {Promise<{ valid: boolean, error?: string }>}
 */
async function validateSourceStock(fromWarehouseId, items, connection = db) {
    if (!fromWarehouseId) {
        return { valid: false, error: "Source warehouse is required" };
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
        return { valid: false, error: "At least one item is required for transfer" };
    }

    // Get source warehouse name
    const [whRows] = await connection.query(
        "SELECT warehouse_name, warehouse_code FROM warehouses WHERE id = ? LIMIT 1",
        [fromWarehouseId]
    );
    const fromWhName = whRows && whRows[0] 
        ? `${whRows[0].warehouse_name}${whRows[0].warehouse_code ? ` (${whRows[0].warehouse_code})` : ''}` 
        : `Warehouse #${fromWarehouseId}`;

    // Consolidate requested quantities by item_id
    const itemQtyMap = new Map();
    for (const item of items) {
        const itemId = Number(item.item_id);
        const qty = parseFloat(item.quantity) || 0;
        if (!itemId || isNaN(itemId)) {
            return { valid: false, error: "Please select a valid item for all transfer rows" };
        }
        if (qty <= 0) {
            return { valid: false, error: "Transfer quantity must be greater than zero for all items" };
        }
        itemQtyMap.set(itemId, (itemQtyMap.get(itemId) || 0) + qty);
    }

    for (const [itemId, requestedQty] of itemQtyMap.entries()) {
        const [rows] = await connection.query(`
            SELECT 
                si.id,
                si.stock_number,
                si.description,
                si.unit,
                IFNULL(SUM(sb.qty_on_hand), 0) AS total_on_hand,
                IFNULL(SUM(sb.qty_reserved), 0) AS total_reserved,
                IFNULL(SUM(sb.qty_on_hand - IFNULL(sb.qty_reserved, 0)), 0) AS available_qty
            FROM stock_items si
            LEFT JOIN stock_balances sb 
                ON si.id = sb.item_id 
                AND sb.warehouse_id = ? 
                AND (sb.deleted_at IS NULL OR sb.deleted_at = '0000-00-00 00:00:00')
            WHERE si.id = ?
            GROUP BY si.id
        `, [fromWarehouseId, itemId]);

        if (!rows || rows.length === 0) {
            return { valid: false, error: `Stock item #${itemId} not found` };
        }

        const itemInfo = rows[0];
        const availableQty = parseFloat(itemInfo.available_qty) || 0;
        const itemName = itemInfo.description || itemInfo.stock_number || `Item #${itemId}`;
        const uom = itemInfo.unit ? ` ${itemInfo.unit}` : '';

        if (availableQty <= 0) {
            return {
                valid: false,
                error: `Source warehouse "${fromWhName}" has NO available stock for "${itemName}" (Available: 0${uom}, Requested: ${requestedQty}${uom}).`
            };
        }

        if (requestedQty > availableQty) {
            return {
                valid: false,
                error: `Insufficient stock for "${itemName}" in source warehouse "${fromWhName}". Available: ${availableQty}${uom}, Requested: ${requestedQty}${uom}.`
            };
        }
    }

    return { valid: true };
}

exports.createTransfer = async (req, res) => {
    try {
        const { 
            from_warehouse_id, 
            to_warehouse_id, 
            transfer_date,
            remarks,
            lorry_number,
            lorry_size,
            driver_name,
            batch_number,
            items 
        } = req.body;
        const userId = req.user ? req.user.id : null;

        if (!from_warehouse_id || !to_warehouse_id) {
            return res.status(400).json({ error: "Source and destination warehouses are required" });
        }

        if (String(from_warehouse_id) === String(to_warehouse_id)) {
            return res.status(400).json({ error: "Source and destination warehouses cannot be the same" });
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: "At least one item is required for transfer" });
        }

        // Validate stock availability in source warehouse
        const stockValidation = await validateSourceStock(from_warehouse_id, items);
        if (!stockValidation.valid) {
            return res.status(400).json({ error: stockValidation.error });
        }

        const transfer = await transferModel.create({
            from_warehouse_id,
            to_warehouse_id,
            transfer_date: transfer_date || new Date().toISOString().split('T')[0],
            remarks: remarks || null,
            lorry_number: lorry_number || null,
            lorry_size: lorry_size || null,
            driver_name: driver_name || null,
            batch_number: batch_number || null,
            status: 1, // Draft
            created_by: userId
        });

        const transferId = transfer.id;

        for (const item of items) {
            const itemBatch = item.batch_number || item.lot_number || batch_number || null;
            await transferItemsModel.create({
                transfer_id: transferId,
                item_id: item.item_id,
                quantity: item.quantity,
                uom: item.uom,
                batch_number: itemBatch,
                lot_number: itemBatch,
                serial_number: item.serial_number || null,
                from_location_id: item.from_location_id || null,
                to_location_id: item.to_location_id || null
            });
        }

        res.status(201).json({ message: "Transfer created", transferId });
    } catch (error) {
        console.error("Error creating transfer:", error);
        res.status(500).json({ error: error.message || "Failed to create transfer" });
    }
};

exports.sendTransfer = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user ? req.user.id : null;
        const transfer = await transferModel.findById(id);

        if (!transfer) return res.status(404).json({ error: "Transfer not found" });
        if (transfer.status !== 1) return res.status(400).json({ error: "Transfer already sent or processed" });

        const items = await transferItemsModel.findWhere({ transfer_id: id });
        if (!items || items.length === 0) {
            return res.status(400).json({ error: "Transfer has no items to send" });
        }

        // Re-validate stock availability in source warehouse before dispatch
        const stockValidation = await validateSourceStock(transfer.from_warehouse_id, items);
        if (!stockValidation.valid) {
            return res.status(400).json({ error: stockValidation.error });
        }

        for (const item of items) {
            // Remove from Source
            await stockTransactionService.createTransaction({
                txn_type: 'TRANSFER_OUT',
                item_id: item.item_id,
                from_warehouse_id: transfer.from_warehouse_id,
                from_location_id: item.from_location_id,
                to_warehouse_id: null,
                quantity: item.quantity,
                lot_number: item.lot_number || item.batch_number || transfer.batch_number || null,
                serial_number: item.serial_number || null,
                reference_doc_type: 'TRANSFER',
                reference_doc_id: id,
                created_by: userId
            });
        }

        await transferModel.update(id, { status: 2 }); // In Transit
        res.status(200).json({ message: "Transfer sent" });
    } catch (error) {
        console.error("Error sending transfer:", error);
        res.status(500).json({ error: error.message || "Failed to send transfer" });
    }
};

exports.receiveTransfer = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user ? req.user.id : null;
        const transfer = await transferModel.findById(id);

        if (!transfer) return res.status(404).json({ error: "Transfer not found" });
        if (transfer.status !== 2) return res.status(400).json({ error: "Transfer must be In Transit to receive" });

        const items = await transferItemsModel.findWhere({ transfer_id: id });

        for (const item of items) {
            // Add to Destination
            await stockTransactionService.createTransaction({
                txn_type: 'TRANSFER_IN',
                item_id: item.item_id,
                from_warehouse_id: null,
                to_warehouse_id: transfer.to_warehouse_id,
                to_location_id: item.to_location_id,
                quantity: item.quantity,
                lot_number: item.lot_number || item.batch_number || transfer.batch_number || null,
                serial_number: item.serial_number || null,
                reference_doc_type: 'TRANSFER',
                reference_doc_id: id,
                created_by: userId
            });
        }

        await transferModel.update(id, { status: 3, received_by: userId }); // Received
        res.status(200).json({ message: "Transfer received" });
    } catch (error) {
        console.error("Error receiving transfer:", error);
        res.status(500).json({ error: "Failed to receive transfer" });
    }
};

exports.getAllTransfers = async (req, res) => {
    try {
        console.log('🔍 [/api/inventory/transfer] req.user:', req.user, 'query:', req.query);
        let agentFilter = "";
        const params = [];

        let agentId = req.user?.agent_id || req.query.agent_id;
        let isAgent = req.user?.role?.toLowerCase() === 'agent' || Boolean(agentId);

        if (!isAgent && req.user?.id) {
            const [agtRows] = await db.query("SELECT id FROM agents WHERE user_id = ? AND deleted_at IS NULL LIMIT 1", [req.user.id]);
            if (agtRows && agtRows.length > 0) {
                isAgent = true;
                agentId = agtRows[0].id;
            }
        }

        if (isAgent) {
            const targetUserId = req.user?.id || 0;
            const targetAgentId = agentId || 0;
            agentFilter = `
                AND (
                    t.created_by = ? 
                    OR t.from_warehouse_id IN (
                        SELECT aw.warehouse_id 
                        FROM agent_warehouses aw 
                        JOIN warehouses w ON aw.warehouse_id = w.id 
                        WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                          AND LOWER(w.warehouse_code) != 'rtwh'
                          AND LOWER(w.warehouse_name) != 'retail warehouse'
                    )
                    OR t.to_warehouse_id IN (
                        SELECT aw.warehouse_id 
                        FROM agent_warehouses aw 
                        JOIN warehouses w ON aw.warehouse_id = w.id 
                        WHERE (aw.agent_id = ? OR aw.agent_id = (SELECT id FROM agents WHERE user_id = ?))
                          AND LOWER(w.warehouse_code) != 'rtwh'
                          AND LOWER(w.warehouse_name) != 'retail warehouse'
                    )
                )
            `;
            params.push(targetUserId, targetAgentId, targetUserId, targetAgentId, targetUserId);
        } else if (req.query.created_by) {
            agentFilter = " AND t.created_by = ?";
            params.push(req.query.created_by);
        }

        const [transfers] = await db.query(`
            SELECT t.*, 
                   fw.warehouse_name as from_warehouse_name, fw.warehouse_code as from_warehouse_code,
                   tw.warehouse_name as to_warehouse_name, tw.warehouse_code as to_warehouse_code
            FROM stock_transfers t
            LEFT JOIN warehouses fw ON t.from_warehouse_id = fw.id
            LEFT JOIN warehouses tw ON t.to_warehouse_id = tw.id
            WHERE (t.deleted_at IS NULL OR t.deleted_at = '0000-00-00 00:00:00') ${agentFilter}
            ORDER BY t.id DESC
        `, params);

        res.status(200).json(transfers);
    } catch (error) {
        console.error("Error fetching transfers:", error);
        res.status(500).json({ error: "Failed to fetch transfers" });
    }
};

exports.getTransferById = async (req, res) => {
    try {
        const { id } = req.params;
        let agentFilter = "";
        const params = [id];

        if (req.user?.role === 'agent') {
            const targetUserId = req.user.id;
            const targetAgentId = req.user.agent_id || 0;
            agentFilter = `
                AND (
                    t.created_by = ? 
                    OR t.from_warehouse_id IN (SELECT warehouse_id FROM agent_warehouses WHERE agent_id = ? OR agent_id = (SELECT id FROM agents WHERE user_id = ?))
                    OR t.to_warehouse_id IN (SELECT warehouse_id FROM agent_warehouses WHERE agent_id = ? OR agent_id = (SELECT id FROM agents WHERE user_id = ?))
                )
            `;
            params.push(targetUserId, targetAgentId, targetUserId, targetAgentId, targetUserId);
        }

        const [transfers] = await db.query(`
            SELECT t.*, 
                   fw.warehouse_name as from_warehouse_name, fw.description as from_warehouse_location, fw.warehouse_code as from_warehouse_code,
                   tw.warehouse_name as to_warehouse_name, tw.description as to_warehouse_location, tw.warehouse_code as to_warehouse_code,
                   u.name as created_by_name,
                   ru.name as received_by_name
            FROM stock_transfers t
            LEFT JOIN warehouses fw ON t.from_warehouse_id = fw.id
            LEFT JOIN warehouses tw ON t.to_warehouse_id = tw.id
            LEFT JOIN users u ON t.created_by = u.id
            LEFT JOIN users ru ON t.received_by = ru.id
            WHERE t.id = ? AND (t.deleted_at IS NULL OR t.deleted_at = '0000-00-00 00:00:00') ${agentFilter}
        `, params);
        
        if (transfers.length === 0) return res.status(404).json({ error: "Transfer not found" });
        const transfer = transfers[0];
        
        // Map to uniform fields for PDF
        transfer.supplier_name = transfer.from_warehouse_name;
        transfer.supplier_address = transfer.from_warehouse_location;
        
        transfer.customer_name = transfer.to_warehouse_name;
        transfer.customer_address = transfer.to_warehouse_location;

        const [items] = await db.query(`
            SELECT ti.*, s.description as item_name, s.stock_number, s.unit as stock_unit, s.part_number, s.model,
                   fl.location_code as from_location_code, fl.location_name as from_location_name,
                   tl.location_code as to_location_code, tl.location_name as to_location_name
            FROM stock_transfer_items ti
            LEFT JOIN stock_items s ON ti.item_id = s.id
            LEFT JOIN locations fl ON ti.from_location_id = fl.id
            LEFT JOIN locations tl ON ti.to_location_id = tl.id
            WHERE ti.transfer_id = ?
        `, [id]);
        
        transfer.items = items;
        res.status(200).json(transfer);
    } catch (error) {
        console.error("Error fetching transfer by id:", error);
        res.status(500).json({ error: "Failed to fetch transfer" });
    }
};
