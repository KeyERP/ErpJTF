const db = require("../../../config/db");

class PickingService {
    /**
     * Get available stock for an item based on a picking strategy.
     * @param {number} itemId 
     * @param {number} warehouseId 
     * @param {string} strategy - 'FIFO', 'LIFO', 'FEFO'
     * @returns {Promise<Array>} List of available lots/locations with quantities
     */
    async getPickList(itemId, warehouseId, strategy = 'FIFO') {
        let orderBy = '';
        switch (strategy.toUpperCase()) {
            case 'LIFO':
                orderBy = 'sb.created_at DESC';
                break;
            case 'FEFO':
                orderBy = 'sb.expiry_date ASC';
                break;
            case 'FIFO':
            default:
                orderBy = 'sb.created_at ASC';
                break;
        }

        const query = `
            SELECT 
                sb.id as balance_id,
                sb.warehouse_id,
                sb.location_id,
                l.location_code,
                sb.lot_number,
                sb.serial_number,
                sb.expiry_date,
                sb.qty_on_hand,
                sb.qty_reserved,
                (sb.qty_on_hand - sb.qty_reserved) as qty_available
            FROM stock_balances sb
            LEFT JOIN locations l ON sb.location_id = l.id
            WHERE sb.item_id = ? AND sb.warehouse_id = ? AND (sb.qty_on_hand - sb.qty_reserved) > 0
            ORDER BY ${orderBy}
        `;

        const [rows] = await db.query(query, [itemId, warehouseId]);
        return rows;
    }

    /**
     * Automatically suggest picks for a required quantity.
     * @param {number} itemId 
     * @param {number} warehouseId 
     * @param {number} requiredQty 
     * @param {string} strategy 
     */
    async suggestPicks(itemId, warehouseId, requiredQty, strategy = 'FIFO') {
        const available = await this.getPickList(itemId, warehouseId, strategy);
        const picks = [];
        let remaining = parseFloat(requiredQty);

        for (const lot of available) {
            if (remaining <= 0) break;

            const qtyToPick = Math.min(remaining, parseFloat(lot.qty_available));
            picks.push({
                ...lot,
                qty_to_pick: qtyToPick
            });
            remaining -= qtyToPick;
        }

        return {
            picks,
            total_picked: parseFloat(requiredQty) - remaining,
            fully_allocated: remaining <= 0,
            shortage: remaining > 0 ? remaining : 0
        };
    }
}

module.exports = new PickingService();
