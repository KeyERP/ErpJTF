const BayModel = require('./bay.model');
const { getUserDisplayName } = require('../_shared/base.controller');

class BayController {
  // Get all bays
  static async getAll(req, res) {
    try {
      const { warehouse_id } = req.query;

      if (!warehouse_id) {
        return res.status(400).json({ error: 'warehouse_id is required' });
      }

      const bays = await BayModel.getAll(warehouse_id);
      res.json({ data: bays, count: bays.length });
    } catch (error) {
      console.error('BayController.getAll() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Get bay by ID
  static async getById(req, res) {
    try {
      const { id } = req.params;
      const bay = await BayModel.getById(id);

      if (!bay) {
        return res.status(404).json({ error: 'Bay not found' });
      }

      res.json({ data: bay });
    } catch (error) {
      console.error('BayController.getById() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Create new bay
  static async create(req, res) {
    try {
      const { warehouse_id, bay_number, bay_name, description, capacity } = req.body;
      const created_by = getUserDisplayName(req);

      // Validation
      if (!warehouse_id || !bay_number) {
        return res.status(400).json({ error: 'warehouse_id and bay_number are required' });
      }

      // Check for duplicate
      const exists = await BayModel.bayNumberExists(warehouse_id, bay_number);
      if (exists) {
        return res.status(400).json({ error: `Bay ${bay_number} already exists in this warehouse` });
      }

      const bay = await BayModel.create({
        warehouse_id,
        bay_number,
        bay_name,
        description,
        capacity,
        created_by
      });

      res.status(201).json({ data: bay, message: 'Bay created successfully' });
    } catch (error) {
      console.error('BayController.create() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Update bay
  static async update(req, res) {
    try {
      const { id } = req.params;
      const { bay_number, bay_name, description, capacity, is_active } = req.body;
      const updated_by = req.user?.id;

      const existingBay = await BayModel.getById(id);
      if (!existingBay) {
        return res.status(404).json({ error: 'Bay not found' });
      }

      // Check for duplicate if bay_number changed
      if (bay_number && bay_number !== existingBay.bay_number) {
        const exists = await BayModel.bayNumberExists(existingBay.warehouse_id, bay_number, id);
        if (exists) {
          return res.status(400).json({ error: `Bay ${bay_number} already exists in this warehouse` });
        }
      }

      const updatedBay = await BayModel.update(id, {
        bay_number: bay_number || existingBay.bay_number,
        bay_name: bay_name || existingBay.bay_name,
        description,
        capacity,
        is_active: is_active !== undefined ? is_active : existingBay.is_active,
        updated_by
      });

      res.json({ data: updatedBay, message: 'Bay updated successfully' });
    } catch (error) {
      console.error('BayController.update() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Delete bay
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const deleted_by = req.user?.id;

      const bay = await BayModel.getById(id);
      if (!bay) {
        return res.status(404).json({ error: 'Bay not found' });
      }

      await BayModel.delete(id, deleted_by);
      res.json({ message: 'Bay deleted successfully' });
    } catch (error) {
      console.error('BayController.delete() error:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = BayController;
