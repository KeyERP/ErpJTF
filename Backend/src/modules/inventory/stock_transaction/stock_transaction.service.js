const stockTransactionModel = require("./stock_transaction.model");
const stockBalanceModel = require("../stock_balance/stock_balance.model");
const db = require("../../../config/db"); // Adjusted path

class StockTransactionService {
    /**
     * Process a stock transaction: log it and update the balance.
     * @param {Object} data - { txn_type, item_id, from_warehouse_id, to_warehouse_id, from_location_id, to_location_id, quantity, lot_number, serial_number, reference_doc_type, reference_doc_id, created_by }
     * @param {Object} options - { connection }
     */
    async createTransaction(data, options = {}) {
        const {
            txn_type,
            item_id,
            from_warehouse_id,
            to_warehouse_id,
            from_location_id,
            to_location_id,
            quantity,
            lot_number,
            serial_number,
            reference_doc_type,
            reference_doc_id,
            created_by
        } = data;

        // 1. Log Transaction
        await stockTransactionModel.create({
            txn_type,
            item_id,
            from_warehouse_id,
            to_warehouse_id,
            from_location_id,
            to_location_id,
            quantity,
            lot_number,
            serial_number,
            reference_doc_type,
            reference_doc_id,
            created_by,
            txn_date: new Date()
        }, options);

        // 2. Update Balances
        // Subtract from source
        if (from_warehouse_id) {
            await this._updateBalance({
                warehouse_id: from_warehouse_id,
                location_id: from_location_id,
                item_id,
                quantity,
                lot_number,
                serial_number,
                operation: 'subtract'
            }, options);
        }

        // Add to destination
        if (to_warehouse_id) {
            await this._updateBalance({
                warehouse_id: to_warehouse_id,
                location_id: to_location_id,
                item_id,
                quantity,
                lot_number,
                serial_number,
                operation: 'add'
            }, options);
        }
    }

    async _updateBalance({ warehouse_id, location_id, item_id, quantity, lot_number, serial_number, operation }, options = {}) {
        // Build query criteria for advanced tracking
        const criteria = { 
            warehouse_id, 
            item_id,
            location_id: location_id || null,
            lot_number: lot_number || null,
            serial_number: serial_number || null
        };

        const balance = await stockBalanceModel.findOne(criteria, options);

        if (balance) {
            const currentQty = parseFloat(balance.qty_on_hand) || 0;
            const change = parseFloat(quantity);
            if (operation === 'subtract' && currentQty < change) {
                // Check if general warehouse balance covers the deduction
                const [genRows] = await (options.connection || db).query(
                    "SELECT SUM(qty_on_hand) as total_qty FROM stock_balances WHERE warehouse_id = ? AND item_id = ? AND (deleted_at IS NULL OR deleted_at = '0000-00-00 00:00:00')",
                    [warehouse_id, item_id]
                );
                const totalWhQty = parseFloat(genRows[0]?.total_qty) || 0;
                if (totalWhQty < change) {
                    throw new Error(`Insufficient stock in warehouse #${warehouse_id} to deduct ${change}. Available: ${totalWhQty}.`);
                }
            }
            const newQty = operation === 'add' ? currentQty + change : currentQty - change;

            await stockBalanceModel.update(balance.id, { qty_on_hand: newQty }, options);
        } else {
            if (operation === 'subtract') {
                // Fallback 1: check if a general stock balance exists for (warehouse_id, item_id)
                const genBalance = await stockBalanceModel.findOne({ warehouse_id, item_id }, options);
                if (genBalance) {
                    const currentQty = parseFloat(genBalance.qty_on_hand) || 0;
                    const change = parseFloat(quantity);
                    if (currentQty < change) {
                        throw new Error(`Insufficient stock in warehouse #${warehouse_id} to deduct ${change}. Available: ${currentQty}.`);
                    }
                    const newQty = currentQty - change;
                    await stockBalanceModel.update(genBalance.id, { qty_on_hand: newQty }, options);
                    return;
                }
                throw new Error(`Cannot deduct stock: No stock balance entry exists in warehouse #${warehouse_id} for item #${item_id}.`);
            }
            // Create new balance entry for this specific dimension
            await stockBalanceModel.create({
                ...criteria,
                qty_on_hand: quantity,
                qty_reserved: 0
            }, options);
        }
    }
}

module.exports = new StockTransactionService();
