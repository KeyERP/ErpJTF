const ShelfModel = require('./shelf.model');
const { getUserDisplayName } = require('../_shared/base.controller');

class ShelfController {
  static async getAll(req, res) {
    try {
      const { rack_id } = req.query;

      if (!rack_id) {
        return res.status(400).json({ error: 'rack_id is required' });
      }

      const shelves = await ShelfModel.getAll(rack_id);
      res.json({ data: shelves, count: shelves.length });
    } catch (error) {
      console.error('ShelfController.getAll() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async getById(req, res) {
    try {
      const { id } = req.params;
      const shelf = await ShelfModel.getById(id);

      if (!shelf) {
        return res.status(404).json({ error: 'Shelf not found' });
      }

      res.json({ data: shelf });
    } catch (error) {
      console.error('ShelfController.getById() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async create(req, res) {
    try {
      const { rack_id, shelf_number, shelf_name, description, capacity } = req.body;
      const created_by = getUserDisplayName(req);

      if (!rack_id || !shelf_number) {
        return res.status(400).json({ error: 'rack_id and shelf_number are required' });
      }

      const exists = await ShelfModel.shelfNumberExists(rack_id, shelf_number);
      if (exists) {
        return res.status(400).json({ error: `Shelf ${shelf_number} already exists in this rack` });
      }

      const shelf = await ShelfModel.create({
        rack_id,
        shelf_number,
        shelf_name,
        description,
        capacity,
        created_by
      });

      res.status(201).json({ data: shelf, message: 'Shelf created successfully' });
    } catch (error) {
      console.error('ShelfController.create() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async update(req, res) {
    try {
      const { id } = req.params;
      const { shelf_number, shelf_name, description, capacity, is_active } = req.body;
      const updated_by = req.user?.id;

      const existingShelf = await ShelfModel.getById(id);
      if (!existingShelf) {
        return res.status(404).json({ error: 'Shelf not found' });
      }

      if (shelf_number && shelf_number !== existingShelf.shelf_number) {
        const exists = await ShelfModel.shelfNumberExists(existingShelf.rack_id, shelf_number, id);
        if (exists) {
          return res.status(400).json({ error: `Shelf ${shelf_number} already exists in this rack` });
        }
      }

      const updatedShelf = await ShelfModel.update(id, {
        shelf_number: shelf_number || existingShelf.shelf_number,
        shelf_name: shelf_name || existingShelf.shelf_name,
        description,
        capacity,
        is_active: is_active !== undefined ? is_active : existingShelf.is_active,
        updated_by
      });

      res.json({ data: updatedShelf, message: 'Shelf updated successfully' });
    } catch (error) {
      console.error('ShelfController.update() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;
      const deleted_by = req.user?.id;

      const shelf = await ShelfModel.getById(id);
      if (!shelf) {
        return res.status(404).json({ error: 'Shelf not found' });
      }

      await ShelfModel.delete(id, deleted_by);
      res.json({ message: 'Shelf deleted successfully' });
    } catch (error) {
      console.error('ShelfController.delete() error:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = ShelfController;
