const db = require("../../config/db");
const stockItemModel = require("../master/stockItem/stockItem.model");

exports.getCatalog = async (supplierId, isAdmin = false) => {
    try {
        // Fetch all stock items that are in the SRM catalog and marked as visible
        // If isAdmin, show all. If supplier, show only visible.
        let query = `
            SELECT si.*, sci.is_visible, sci.show_qty, sci.override_qty_default, sci.display_order
            FROM stock_items si
            LEFT JOIN srm2_catalog_settings sci ON si.id = sci.item_id
            WHERE si.deleted_at IS NULL
        `;
        
        if (!isAdmin) {
            query += " AND sci.is_visible = 1";
        }

        query += " ORDER BY sci.display_order ASC, si.id DESC";

        const [items] = await db.query(query);

        // Fetch stock levels
        const [stockBalances] = await db.query(
            "SELECT item_id, SUM(qty_on_hand) as total_qty FROM stock_balances GROUP BY item_id"
        );

        const stockMap = stockBalances.reduce((acc, row) => {
            acc[row.item_id] = row.total_qty;
            return acc;
        }, {});

        return items.map(item => ({
            ...item,
            system_qty: stockMap[item.id] || 0,
            display_qty: item.override_qty_default !== null ? item.override_qty_default : (stockMap[item.id] || 0)
        }));

    } catch (error) {
        console.error("Error in srmService.getCatalog:", error);
        throw error;
    }
};

exports.updateCatalogItem = async (data, userId) => {
    const { item_id, is_visible, show_qty, override_qty_default, display_order } = data;
    
    const query = `
        INSERT INTO srm2_catalog_settings 
        (item_id, is_visible, show_qty, override_qty_default, display_order, created_by, updated_by)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
        is_visible = VALUES(is_visible),
        show_qty = VALUES(show_qty),
        override_qty_default = VALUES(override_qty_default),
        display_order = VALUES(display_order),
        updated_by = VALUES(updated_by)
    `;

    await db.query(query, [
        item_id, 
        is_visible ?? 1, 
        show_qty ?? 1, 
        override_qty_default, 
        display_order ?? 999,
        userId, userId
    ]);
};
