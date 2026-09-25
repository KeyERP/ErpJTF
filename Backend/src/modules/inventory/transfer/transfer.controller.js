const transferModel = require("./transfer.model");
const transferItemsModel = require("./transfer_items.model");
const stockTransactionService = require("../stock_transaction/stock_transaction.service");
const db = require("../../../config/db");

exports.createTransfer = async (req, res) => {
    try {
        const { from_warehouse_id, to_warehouse_id, items } = req.body;
        const userId = req.user.id;

        const transfer = await transferModel.create({
            from_warehouse_id,
            to_warehouse_id,
            status: 1, // Draft
            created_by: userId
        });

        const transferId = transfer.id;

        if (items && items.length > 0) {
            for (const item of items) {
                await transferItemsModel.create({
                    transfer_id: transferId,
                    item_id: item.item_id,
                    quantity: item.quantity,
                    uom: item.uom,
                    lot_number: item.lot_number,
                    serial_number: item.serial_number,
                    from_location_id: item.from_location_id,
                    to_location_id: item.to_location_id
                });
            }
        }

        res.status(201).json({ message: "Transfer created", transferId });
    } catch (error) {
        console.error("Error creating transfer:", error);
        res.status(500).json({ error: "Failed to create transfer" });
    }
};

exports.sendTransfer = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const transfer = await transferModel.findById(id);

        if (!transfer) return res.status(404).json({ error: "Transfer not found" });
        if (transfer.status !== 1) return res.status(400).json({ error: "Transfer already sent or processed" });

        const items = await transferItemsModel.findWhere({ transfer_id: id });

        for (const item of items) {
            // Remove from Source
            await stockTransactionService.createTransaction({
                txn_type: 'TRANSFER_OUT',
                item_id: item.item_id,
                from_warehouse_id: transfer.from_warehouse_id,
                from_location_id: item.from_location_id,
                to_warehouse_id: null,
                quantity: item.quantity,
                lot_number: item.lot_number,
                serial_number: item.serial_number,
                reference_doc_type: 'TRANSFER',
                reference_doc_id: id,
                created_by: userId
            });
        }

        await transferModel.update(id, { status: 2 }); // In Transit
        res.status(200).json({ message: "Transfer sent" });
    } catch (error) {
        console.error("Error sending transfer:", error);
        res.status(500).json({ error: "Failed to send transfer" });
    }
};

exports.receiveTransfer = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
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
                lot_number: item.lot_number,
                serial_number: item.serial_number,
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
        let agentFilter = "";
        const params = [];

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
        } else if (req.query.agent_id) {
            const targetAgentId = req.query.agent_id;
            agentFilter = `
                AND (
                    t.created_by = (SELECT user_id FROM agents WHERE id = ?)
                    OR t.from_warehouse_id IN (SELECT warehouse_id FROM agent_warehouses WHERE agent_id = ?)
                    OR t.to_warehouse_id IN (SELECT warehouse_id FROM agent_warehouses WHERE agent_id = ?)
                )
            `;
            params.push(targetAgentId, targetAgentId, targetAgentId);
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
                   tw.warehouse_name as to_warehouse_name, tw.description as to_warehouse_location, tw.warehouse_code as to_warehouse_code
            FROM stock_transfers t
            LEFT JOIN warehouses fw ON t.from_warehouse_id = fw.id
            LEFT JOIN warehouses tw ON t.to_warehouse_id = tw.id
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
            SELECT ti.*, s.description as item_name 
            FROM stock_transfer_items ti
            LEFT JOIN stock_items s ON ti.item_id = s.id
            WHERE ti.transfer_id = ?
        `, [id]);
        
        transfer.items = items;
        res.status(200).json(transfer);
    } catch (error) {
        console.error("Error fetching transfer by id:", error);
        res.status(500).json({ error: "Failed to fetch transfer" });
    }
};
