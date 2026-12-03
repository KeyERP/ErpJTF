const db = require("../../config/db");
const stockItemModel = require("../master/stockItem/stockItem.model");

exports.resolvePrice = async (itemId, customerId, includeHidden = false) => {
    try {
        // 1. Fetch Item Details (Default Master Price)
        const item = await stockItemModel.findById(itemId);
        if (!item) return null;

        let finalPrice = item.cost_price || 0;
        let pricingSource = "Master Price";
        let showPrice = true;

        // 2. Fetch Catalog Settings
        const [catalogSettings] = await db.query(
            "SELECT * FROM crm_catalog_items WHERE item_id = ?",
            [itemId]
        );

        if (catalogSettings && catalogSettings.length > 0) {
            const settings = catalogSettings[0];
            if (!settings.is_visible && !includeHidden) return null; // Item not visible to CRM

            showPrice = !!settings.show_price;

            if (settings.override_price_default) {
                finalPrice = settings.override_price_default;
                pricingSource = "Catalog Override";
            }
        }

        // 3. Fetch Active Pricing Rules (Customer Specific or Global)
        // Priority: Higher number = Higher priority
        const currentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const query = `
            SELECT * FROM crm_price_rules 
            WHERE item_id = ? 
            AND (customer_id = ? OR customer_id IS NULL)
            AND start_date <= ? 
            AND end_date >= ?
            ORDER BY priority DESC, created_at DESC
            LIMIT 1
        `;

        const [rules] = await db.query(query, [itemId, customerId, currentDate, currentDate]);

        if (rules && rules.length > 0) {
            finalPrice = rules[0].price;
            pricingSource = rules[0].customer_id ? "Customer Rule" : "Global Rule";
        }

        return {
            price: parseFloat(finalPrice),
            source: pricingSource,
            show_price: showPrice
        };

    } catch (error) {
        console.error("Error resolving price:", error);
        throw error;
    }
};
