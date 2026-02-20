const stockTransactionModel = require("./stock_transaction.model");
const stockBalanceModel = require("../stock_balance/stock_balance.model");
const db = require("../../../config/db"); // Adjusted path

class StockTransactionService {
    /**
     * Process a stock transaction: log it and update the balance.
     * @param {Object} transactionData - { txn_type, item_id, from_warehouse_id, to_warehouse_id, quantity, reference_doc_type, reference_doc_id, created_by }
     * @param {Object} connection - Optional transaction connection
     */
    async createTransaction(transactionData, connection = null) {
        const {
            txn_type,
            item_id,
            from_warehouse_id,
            to_warehouse_id,
            quantity, // Absolute quantity involved
            reference_doc_type,
            reference_doc_id,
            created_by
        } = transactionData;

        // Use passed connection or get a new one (managing transaction scope is caller's responsibility usually, 
        // but here we can support both)
        // For simplicity in this existing codebase style, we assume `model.create` and `model.update` can take a connection or we manage SQL directly if needed.
        // Since BaseModel might not support passing connection easily, we might need to use raw queries for atomicity or rely on BaseModel if it supports it.
        // Checking BaseModel usage in other files... usually it's `model.create(data)`.

        // 1. Log Transaction
        await stockTransactionModel.create({
            txn_type,
            item_id,
            from_warehouse_id,
            to_warehouse_id,
            quantity,
            reference_doc_type,
            reference_doc_id,
            created_by,
            txn_date: new Date()
        }); // TODO: Add transaction support if BaseModel allows

        // 2. Update Balances

        // CASE A: INCOMING (GRN, RETURN_IN, ADJ_IN) -> Adds to to_warehouse
        if (to_warehouse_id) {
            await this._updateBalance(to_warehouse_id, item_id, quantity, 'add');
        }

        // CASE B: OUTGOING (ISSUE, RETURN_OUT, ADJ_OUT) -> Removes from from_warehouse
        if (from_warehouse_id) {
            await this._updateBalance(from_warehouse_id, item_id, quantity, 'subtract');
        }

        // CASE C: TRANSFER (MOVE) -> Remove from 'from', Add to 'to'
        // This is handled by passing both from_warehouse_id and to_warehouse_id.
    }

    async _updateBalance(warehouse_id, item_id, quantity, operation) {
        // Check if balance exists
        const balance = await stockBalanceModel.findOne({ warehouse_id, item_id });

        if (balance) {
            let newQty = parseFloat(balance.qty_on_hand);
            if (operation === 'add') {
                newQty += parseFloat(quantity);
            } else {
                newQty -= parseFloat(quantity);
            }

            await stockBalanceModel.update(balance.id, { qty_on_hand: newQty });
        } else {
            if (operation === 'subtract') {
                throw new Error(`Cannot subtract stock from non-existent balance for Item ${item_id} at Warehouse ${warehouse_id}`);
            }
            // Create new balance
            await stockBalanceModel.create({
                warehouse_id,
                item_id,
                qty_on_hand: quantity,
                qty_reserved: 0
            });
        }
    }
}

module.exports = new StockTransactionService();
