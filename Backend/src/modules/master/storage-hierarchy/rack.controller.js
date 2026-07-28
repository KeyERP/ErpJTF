const RackModel = require('./rack.model');
const { getUserDisplayName } = require('../_shared/base.controller');

class RackController {
  static async getAll(req, res) {
    try {
      const { row_id } = req.query;

      if (!row_id) {
        return res.status(400).json({ error: 'row_id is required' });
      }

      const racks = await RackModel.getAll(row_id);
      res.json({ data: racks, count: racks.length });
    } catch (error) {
      console.error('RackController.getAll() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async getById(req, res) {
    try {
      const { id } = req.params;
      const rack = await RackModel.getById(id);

      if (!rack) {
        return res.status(404).json({ error: 'Rack not found' });
      }

      res.json({ data: rack });
    } catch (error) {
      console.error('RackController.getById() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async create(req, res) {
    try {
      const { row_id, rack_number, rack_name, description, capacity } = req.body;
      const created_by = getUserDisplayName(req);

      if (!row_id || !rack_number) {
        return res.status(400).json({ error: 'row_id and rack_number are required' });
      }

      const exists = await RackModel.rackNumberExists(row_id, rack_number);
      if (exists) {
        return res.status(400).json({ error: `Rack ${rack_number} already exists in this row` });
      }

      const rack = await RackModel.create({
        row_id,
        rack_number,
        rack_name,
        description,
        capacity,
        created_by
      });

      res.status(201).json({ data: rack, message: 'Rack created successfully' });
    } catch (error) {
      console.error('RackController.create() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async update(req, res) {
    try {
      const { id } = req.params;
      const { rack_number, rack_name, description, capacity, is_active } = req.body;
      const updated_by = req.user?.id;

      const existingRack = await RackModel.getById(id);
      if (!existingRack) {
        return res.status(404).json({ error: 'Rack not found' });
      }

      if (rack_number && rack_number !== existingRack.rack_number) {
        const exists = await RackModel.rackNumberExists(existingRack.row_id, rack_number, id);
        if (exists) {
          return res.status(400).json({ error: `Rack ${rack_number} already exists in this row` });
        }
      }

      const updatedRack = await RackModel.update(id, {
        rack_number: rack_number || existingRack.rack_number,
        rack_name: rack_name || existingRack.rack_name,
        description,
        capacity,
        is_active: is_active !== undefined ? is_active : existingRack.is_active,
        updated_by
      });

      res.json({ data: updatedRack, message: 'Rack updated successfully' });
    } catch (error) {
      console.error('RackController.update() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;
      const deleted_by = req.user?.id;

      const rack = await RackModel.getById(id);
      if (!rack) {
        return res.status(404).json({ error: 'Rack not found' });
      }

      await RackModel.delete(id, deleted_by);
      res.json({ message: 'Rack deleted successfully' });
    } catch (error) {
      console.error('RackController.delete() error:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = RackController;
