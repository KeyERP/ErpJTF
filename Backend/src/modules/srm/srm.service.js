const db = require("../../config/db");
const stockItemModel = require("../master/stockitem/stockitem.model");

exports.resolvePrice = async (itemId, supplierId, includeHidden = false) => {
    try {
        // 1. Fetch Item Details
        const item = await stockItemModel.findById(itemId);
        if (!item) return null;

        let finalPrice = item.cost_price || 0;
        let pricingSource = "Master Price";
        let showPrice = true;
        let showQty = true;

        // 2. Fetch Catalog Settings
        const supplierIdParam = supplierId || null;
        const [catalogSettings] = await db.query(
            "SELECT * FROM srm_catalog_items WHERE item_id = ? AND (supplier_id = ? OR supplier_id IS NULL) AND is_active = 1",
            [itemId, supplierIdParam]
        );

        if (catalogSettings && catalogSettings.length > 0) {
            const settings = catalogSettings[0];
            
            showPrice = !!settings.show_price;
            showQty = !!settings.show_qty;

            if (settings.price) {
                finalPrice = settings.price;
                pricingSource = "Catalog Override";
            }
        }

        // 3. Fetch Active Pricing Rules (Supplier Specific or Global)
        const query = `
            SELECT * FROM srm_rules 
            WHERE item_category_id = ? 
            AND (supplier_id = ? OR supplier_id IS NULL)
            AND is_active = 1
            ORDER BY supplier_id DESC
            LIMIT 1
        `;

        const [rules] = await db.query(query, [item.group, supplierIdParam]);

        if (rules && rules.length > 0) {
            const rule = rules[0];
            if (rule.markup_percent) {
                finalPrice = parseFloat(finalPrice) * (1 + parseFloat(rule.markup_percent) / 100);
            } else if (rule.discount_percent) {
                finalPrice = parseFloat(finalPrice) * (1 - parseFloat(rule.discount_percent) / 100);
            }
            pricingSource = rule.supplier_id ? "Supplier Rule" : "Global Rule";
        }

        return {
            price: parseFloat(finalPrice).toFixed(2),
            source: pricingSource,
            show_price: showPrice,
            show_qty: showQty
        };

    } catch (error) {
        console.error("Error resolving supplier price:", error);
        throw error;
    }
};
