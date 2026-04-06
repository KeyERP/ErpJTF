const locationModel = require("./location.model");

exports.createLocation = async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await locationModel.create({ ...req.body, created_by: userId });
        res.status(201).json({ success: true, data: result });
    } catch (error) {
        console.error("Error creating location:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateLocation = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const result = await locationModel.update(id, { ...req.body, updated_by: userId });
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error updating location:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteLocation = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        await locationModel.delete(id, userId);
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
