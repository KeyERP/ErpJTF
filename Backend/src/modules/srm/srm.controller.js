const srmService = require("./srm.service");
const db = require("../../config/db");

exports.getCatalog = async (req, res) => {
    try {
        // In a real system, we'd filter by what the company currently needs.
        // For now, we'll return items from srm_catalog.json (offline) or stock_items (online)
        const isOffline = process.env.DB_ENABLED === 'false';
        
        if (isOffline) {
            const catalog = await srmService.getCatalog();
            // If catalog is empty, let's provide some default procurement needs
            if (catalog.length === 0) {
                const defaults = [
                    { id: 101, description: "Raw Steel Sheets", stock_number: "RAW-001", target_qty: 500, unit: "KG", category: "Raw Material" },
                    { id: 102, description: "Industrial Lubricant", stock_number: "CHEM-021", target_qty: 100, unit: "Liters", category: "Chemicals" },
                    { id: 103, description: "Hydraulic Pumps", stock_number: "COMP-005", target_qty: 10, unit: "Units", category: "Components" }
                ];
                return res.json(defaults);
            }
            return res.json(catalog);
        } else {
            // Online mode: Fetch from DB (can be customized to show RFQs)
            const [stockItems] = await db.query("SELECT id, description, stock_number FROM stock_items LIMIT 50");
            res.json(stockItems.map(item => ({
                ...item,
                target_qty: 0,
                unit: "Units",
                category: "General"
            })));
        }
    } catch (error) {
        console.error("Error fetching SRM catalog:", error);
        res.status(500).json({ error: "Failed to fetch procurement catalog" });
    }
};

exports.submitOffer = async (req, res) => {
    try {
        const { items, notes } = req.body;
        const supplierId = req.user.supplier_id || req.user.id;
        
        if (!items || items.length === 0) {
            return res.status(400).json({ error: "No items provided in offer" });
        }

        const offer = await srmService.submitOffer({
            supplier_id: supplierId,
            supplier_name: req.user.name,
            items,
            notes,
            total_amount: items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
        });

        res.status(201).json({ message: "Offer submitted successfully", offerId: offer.id });
    } catch (error) {
        console.error("Error submitting SRM offer:", error);
        res.status(500).json({ error: "Failed to submit offer" });
    }
};

exports.getMyOffers = async (req, res) => {
    try {
        const supplierId = req.user.supplier_id || req.user.id;
        const offers = await srmService.getOffersBySupplier(supplierId);
        res.json(offers);
    } catch (error) {
        console.error("Error fetching SRM offers:", error);
        res.status(500).json({ error: "Failed to fetch offers" });
    }
};
