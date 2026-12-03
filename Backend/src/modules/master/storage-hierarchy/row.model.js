const db = require('../../../config/database');

class RowModel {
  static tableName = 'bay_rows';

  // Get all rows for a bay
  static async getAll(bayId = null) {
    try {
      let query = `SELECT * FROM ${this.tableName} WHERE deleted_at IS NULL`;
      const params = [];

      if (bayId) {
        query += ' AND bay_id = ?';
        params.push(bayId);
      }

      query += ' ORDER BY row_number ASC';
      const [rows] = await db.pool.execute(query, params);
      return rows;
    } catch (error) {
      console.error('RowModel.getAll() error:', error);
      throw error;
    }
  }

  // Get row by ID
  static async getById(id) {
    try {
      const [rows] = await db.pool.execute(
        `SELECT * FROM ${this.tableName} WHERE id = ? AND deleted_at IS NULL`,
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      console.error('RowModel.getById() error:', error);
      throw error;
    }
  }

  // Create new row
  static async create(data) {
    try {
      const { bay_id, row_number, row_name, description, capacity, created_by } = data;

      const query = `
        INSERT INTO ${this.tableName}
        (bay_id, row_number, row_name, description, capacity, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.pool.execute(query, [
        bay_id,
        row_number,
        row_name,
        description,
        capacity,
        created_by
      ]);

      return { id: result.insertId, ...data };
    } catch (error) {
      console.error('RowModel.create() error:', error);
      throw error;
    }
  }

  // Update row
  static async update(id, data) {
    try {
      const { row_number, row_name, description, capacity, is_active, updated_by } = data;

      const query = `
        UPDATE ${this.tableName}
        SET row_number = ?, row_name = ?, description = ?, capacity = ?, is_active = ?, updated_by = ?
        WHERE id = ?
      `;

      await db.pool.execute(query, [
        row_number,
        row_name,
        description,
        capacity,
        is_active,
        updated_by,
        id
      ]);

      return await this.getById(id);
    } catch (error) {
      console.error('RowModel.update() error:', error);
      throw error;
    }
  }

  // Soft delete row
  static async delete(id, deletedBy) {
    try {
      const query = `
        UPDATE ${this.tableName}
        SET deleted_at = CURRENT_TIMESTAMP, updated_by = ?
        WHERE id = ?
      `;

      await db.pool.execute(query, [deletedBy, id]);
      return true;
    } catch (error) {
      console.error('RowModel.delete() error:', error);
      throw error;
    }
  }

  // Check if row number exists in bay
  static async rowNumberExists(bayId, rowNumber, excludeId = null) {
    try {
      let query = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE bay_id = ? AND row_number = ? AND deleted_at IS NULL`;
      const params = [bayId, rowNumber];

      if (excludeId) {
        query += ' AND id != ?';
        params.push(excludeId);
      }

      const [rows] = await db.pool.execute(query, params);
      return rows[0].count > 0;
    } catch (error) {
      console.error('RowModel.rowNumberExists() error:', error);
      throw error;
    }
  }
}

module.exports = RowModel;
