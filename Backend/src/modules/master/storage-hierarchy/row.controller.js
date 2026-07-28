const RowModel = require('./row.model');
const { getUserDisplayName } = require('../_shared/base.controller');

class RowController {
  // Get all rows
  static async getAll(req, res) {
    try {
      const { bay_id } = req.query;

      if (!bay_id) {
        return res.status(400).json({ error: 'bay_id is required' });
      }

      const rows = await RowModel.getAll(bay_id);
      res.json({ data: rows, count: rows.length });
    } catch (error) {
      console.error('RowController.getAll() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Get row by ID
  static async getById(req, res) {
    try {
      const { id } = req.params;
      const row = await RowModel.getById(id);

      if (!row) {
        return res.status(404).json({ error: 'Row not found' });
      }

      res.json({ data: row });
    } catch (error) {
      console.error('RowController.getById() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Create new row
  static async create(req, res) {
    try {
      const { bay_id, row_number, row_name, description, capacity } = req.body;
      const created_by = getUserDisplayName(req);

      // Validation
      if (!bay_id || !row_number) {
        return res.status(400).json({ error: 'bay_id and row_number are required' });
      }

      // Check for duplicate
      const exists = await RowModel.rowNumberExists(bay_id, row_number);
      if (exists) {
        return res.status(400).json({ error: `Row ${row_number} already exists in this bay` });
      }

      const row = await RowModel.create({
        bay_id,
        row_number,
        row_name,
        description,
        capacity,
        created_by
      });

      res.status(201).json({ data: row, message: 'Row created successfully' });
    } catch (error) {
      console.error('RowController.create() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Update row
  static async update(req, res) {
    try {
      const { id } = req.params;
      const { row_number, row_name, description, capacity, is_active } = req.body;
      const updated_by = req.user?.id;

      const existingRow = await RowModel.getById(id);
      if (!existingRow) {
        return res.status(404).json({ error: 'Row not found' });
      }

      // Check for duplicate if row_number changed
      if (row_number && row_number !== existingRow.row_number) {
        const exists = await RowModel.rowNumberExists(existingRow.bay_id, row_number, id);
        if (exists) {
          return res.status(400).json({ error: `Row ${row_number} already exists in this bay` });
        }
      }

      const updatedRow = await RowModel.update(id, {
        row_number: row_number || existingRow.row_number,
        row_name: row_name || existingRow.row_name,
        description,
        capacity,
        is_active: is_active !== undefined ? is_active : existingRow.is_active,
        updated_by
      });

      res.json({ data: updatedRow, message: 'Row updated successfully' });
    } catch (error) {
      console.error('RowController.update() error:', error);
      res.status(500).json({ error: error.message });
    }
  }

  // Delete row
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const deleted_by = req.user?.id;

      const row = await RowModel.getById(id);
      if (!row) {
        return res.status(404).json({ error: 'Row not found' });
      }

      await RowModel.delete(id, deleted_by);
      res.json({ message: 'Row deleted successfully' });
    } catch (error) {
      console.error('RowController.delete() error:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = RowController;
