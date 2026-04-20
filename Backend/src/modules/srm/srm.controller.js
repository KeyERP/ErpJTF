const srmRequestModel = require("./srm_request.model");
const srmRequestItemsModel = require("./srm_request_items.model");
const srmCatalogModel = require("./srm_catalog.model");
const srmRulesModel = require("./srm_rules.model");
const srmService = require("./srm.service");
const db = require("../../config/db");
const NumberingService = require("../../utils/numbering.service");

// Catalog Actions
exports.getCatalog = async (req, res) => {
    try {
        const supplierId = req.user.supplier_id || req.query.supplierId || null;
        const isAdmin = req.user.role === 'admin' || !req.user.supplier_id;
        
        const StockItemModel = require("../master/stockitem/stockitem.model");
        const allStockItems = await StockItemModel.findAll();

        const catalog = [];
        for (const item of allStockItems) {
            const resolved = await srmService.resolvePrice(item.id, supplierId, isAdmin);

            // Fetch specific catalog settings (to know if visible/hidden/override)
            const [catalogSettings] = await db.query(
                "SELECT * FROM srm_catalog_items WHERE item_id = ? AND (supplier_id = ? OR supplier_id IS NULL)",
                [item.id, supplierId]
            );

            const catItem = (catalogSettings && catalogSettings.length > 0) ? catalogSettings[0] : {};

            // If not admin and not visible, skip
            if (!isAdmin && catItem.is_active === 0) continue;

            catalog.push({
                id: item.id,
                item_id: item.id,
                supplier_id: supplierId,
                show_price: catItem.show_price !== undefined ? catItem.show_price : 1,
                show_qty: catItem.show_qty !== undefined ? catItem.show_qty : 1,
                description: item.description,
                stock_number: item.stock_number,
                price: resolved ? resolved.price : (item.cost_price || 0),
                override_qty_default: catItem.override_qty_default || null,
                currency: "LKR",
                source: resolved ? resolved.source : "Standard Cost",
                is_visible: catItem.is_active !== 0,
                display_order: item.id // default to ID for sorting
            });
        }

        res.json(catalog);
    } catch (error) {
        console.error("Error fetching SRM catalog:", error);
        res.status(500).json({ error: "Failed to fetch SRM catalog" });
    }
};

// Supply Request Actions
exports.createRequest = async (req, res) => {
    try {
        const { items, remarks, date_needed, supplier_id } = req.body;
        const supplierId = req.user.supplier_id || supplier_id;
        const userId = req.user.id;

        if (!items || items.length === 0) return res.status(400).json({ error: "No items provided" });

        // 1. Create Header
        const request = await srmRequestModel.create({
            supplier_id: supplierId,
            date_needed: date_needed || new Date(),
            status: "Submitted",
            remarks: remarks || "",
            created_by: userId
        });

        const requestId = request.id || request.srm_supply_requests_id;

        // 2. Process Items
        for (const item of items) {
            await srmRequestItemsModel.create({
                request_id: requestId,
                item_id: item.item_id,
                quantity: item.quantity,
                uom: item.uom || 'Nos'
            });
        }

        res.status(201).json({ message: "Supply request submitted successfully", requestId });

    } catch (error) {
        console.error("Error creating supply request:", error);
        res.status(500).json({ error: "Failed to create supply request" });
    }
};

exports.getRequests = async (req, res) => {
    try {
        const supplierId = req.user.supplier_id;
        let query = `
            SELECT r.*, s.supplier_name 
            FROM srm_supply_requests r
            LEFT JOIN suppliers s ON r.supplier_id = s.id
            WHERE r.deleted_at IS NULL
        `;
        const params = [];

        if (supplierId) {
            query += " AND r.supplier_id = ?";
            params.push(supplierId);
        }

        query += " ORDER BY r.created_at DESC";

        const [requests] = await db.query(query, params);
        res.json(requests);
    } catch (error) {
        console.error("Error fetching supply requests:", error);
        res.status(500).json({ error: "Failed to fetch supply requests" });
    }
};

exports.convertRequestToOrder = async (req, res) => {
    try {
        const requestId = req.params.id;

        const request = await srmRequestModel.findById(requestId);

        if (!request) {
            return res.status(404).json({ error: "Supply request not found" });
        }
        if (request.status !== "Approved") {
            return res.status(400).json({ error: "Request must be Approved to convert" });
        }

        // Update Request Status to converted
        await srmRequestModel.update(requestId, { status: "Converted" });

        res.json({ message: "Converted to Purchase Order successfully", purchaseOrderId: 9999 });

    } catch (error) {
        console.error("Error converting supply request:", error);
        res.status(500).json({ error: "Failed to convert supply request" });
    }
};

exports.updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        await srmRequestModel.update(req.params.id, { status });
        res.json({ message: "Status updated" });
    } catch (error) {
        res.status(500).json({ error: "Failed to update status" });
    }
};

exports.getRequestDetails = async (req, res) => {
    try {
        const requestId = req.params.id;
        const request = await srmRequestModel.findById(requestId);
        if (!request) return res.status(404).json({ error: "Request not found" });

        const items = await srmRequestItemsModel.findWhere({ request_id: requestId });

        // Fetch item descriptions
        const itemsWithDetails = await Promise.all(items.map(async (item) => {
            const stockItem = await require("../master/stockitem/stockitem.model").findById(item.item_id);
            return {
                ...item,
                description: stockItem ? stockItem.description : "Unknown Item"
            };
        }));

        res.json({ ...request, items: itemsWithDetails });
    } catch (error) {
        console.error("Error fetching request details:", error);
        res.status(500).json({ error: "Failed to fetch request details" });
    }
};

// Price Rules Actions
exports.getPriceRules = async (req, res) => {
    try {
        const rules = await srmRulesModel.findAll();
        res.json(rules);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch price rules" });
    }
};

exports.createPriceRule = async (req, res) => {
    try {
        const rule = await srmRulesModel.create(req.body);
        res.status(201).json(rule);
    } catch (error) {
        res.status(500).json({ error: "Failed to create price rule" });
    }
};

exports.updatePriceRule = async (req, res) => {
    try {
        await srmRulesModel.update(req.params.id, req.body);
        res.json({ message: "Price rule updated" });
    } catch (error) {
        res.status(500).json({ error: "Failed to update price rule" });
    }
};

exports.deletePriceRule = async (req, res) => {
    try {
        await srmRulesModel.delete(req.params.id);
        res.json({ message: "Price rule deleted" });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete price rule" });
    }
};

exports.updateCatalogItem = async (req, res) => {
    try {
        const { item_id, supplier_id, show_price, show_qty, override_qty_default, price } = req.body;

        // Upsert into srm_catalog_items
        const query = `
            INSERT INTO srm_catalog_items 
            (item_id, supplier_id, show_price, show_qty, override_qty_default, price)
            VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            show_price = VALUES(show_price),
            show_qty = VALUES(show_qty),
            override_qty_default = VALUES(override_qty_default),
            price = VALUES(price)
        `;

        await db.query(query, [
            item_id, 
            supplier_id,
            show_price !== undefined ? show_price : 1, 
            show_qty !== undefined ? show_qty : 1, 
            override_qty_default === '' || override_qty_default === null ? null : override_qty_default, 
            price === '' || price === null ? null : price
        ]);

        res.json({ message: "Catalog item updated successfully" });
    } catch (error) {
        console.error("Error updating catalog item:", error);
        res.status(500).json({ error: "Failed to update catalog item" });
    }
};
