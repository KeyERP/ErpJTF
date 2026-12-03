const locationModel = require("./location.model");
const db = require("../../../config/db");
const { getUserDisplayName } = require("../_shared/base.controller");

exports.createLocation = async (req, res) => {
    try {
        const userName = getUserDisplayName(req);
        const { location_code, is_active } = req.body;

        if (!location_code || String(location_code).trim() === "") {
            return res.status(400).json({ success: false, message: "Location code is required." });
        }

        // Check for duplicate location_code
        const [existing] = await db.query(
            "SELECT id FROM locations WHERE LOWER(location_code) = LOWER(?)",
            [String(location_code).trim()]
        );
        if (existing && existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Location Code '${location_code}' already exists. Duplicate location codes are not allowed.`
            });
        }

        const activeVal = is_active !== undefined && is_active !== null ? (is_active ? 1 : 0) : 1;

        const result = await locationModel.create({
            ...req.body,
            location_code: String(location_code).trim(),
            is_active: activeVal,
            created_by: userName,
            updated_by: userName
        });
        res.status(201).json({ success: true, data: result });
    } catch (error) {
        console.error("Error creating location:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateLocation = async (req, res) => {
    try {
        const { id } = req.params;
        const userName = getUserDisplayName(req);
        const { location_code } = req.body;

        if (location_code !== undefined) {
            if (!location_code || String(location_code).trim() === "") {
                return res.status(400).json({ success: false, message: "Location code cannot be empty." });
            }

            // Check for duplicate location_code on update
            const [existing] = await db.query(
                "SELECT id FROM locations WHERE LOWER(location_code) = LOWER(?) AND id != ?",
                [String(location_code).trim(), id]
            );
            if (existing && existing.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Location Code '${location_code}' already exists. Duplicate location codes are not allowed.`
                });
            }
        }

        const result = await locationModel.update(id, { ...req.body, updated_by: userName });
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error updating location:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteLocation = async (req, res) => {
    try {
        const { id } = req.params;
        const userName = getUserDisplayName(req);
        await locationModel.delete(id, userName);
        res.status(200).json({ success: true, message: "Location deleted" });
    } catch (error) {
        console.error("Error deleting location:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAllLocations = async (req, res) => {
    try {
        const { warehouse_id } = req.query;
        let locations;
        if (warehouse_id) {
            locations = await locationModel.findWhere({ warehouse_id });
        } else {
            locations = await locationModel.findAll();
        }
        res.status(200).json({ success: true, data: locations });
    } catch (error) {
        console.error("Error fetching locations:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getLocationById = async (req, res) => {
    try {
        const { id } = req.params;
        const location = await locationModel.findById(id);
        if (!location) return res.status(404).json({ success: false, message: "Location not found" });
        res.status(200).json({ success: true, data: location });
    } catch (error) {
        console.error("Error fetching location by id:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
