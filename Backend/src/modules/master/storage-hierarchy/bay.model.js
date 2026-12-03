const db = require('../../../config/database');

class BayModel {
  static tableName = 'warehouse_bays';

  // Get all bays, optionally filtered by warehouse
  static async getAll(warehouseId = null) {
    try {
      let query = `SELECT * FROM ${this.tableName} WHERE deleted_at IS NULL`;
      const params = [];

      if (warehouseId) {
        query += ' AND warehouse_id = ?';
        params.push(warehouseId);
      }

      query += ' ORDER BY bay_number ASC';
      const [rows] = await db.pool.execute(query, params);
      return rows;
    } catch (error) {
      console.error('BayModel.getAll() error:', error);
      throw error;
    }
  }

  // Get bay by ID
  static async getById(id) {
    try {
      const [rows] = await db.pool.execute(
        `SELECT * FROM ${this.tableName} WHERE id = ? AND deleted_at IS NULL`,
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      console.error('BayModel.getById() error:', error);
      throw error;
    }
  }

  // Create new bay
  static async create(data) {
    try {
      const {
        warehouse_id,
        bay_number,
        bay_name,
        description,
        capacity,
        created_by
      } = data;

      const query = `
        INSERT INTO ${this.tableName}
        (warehouse_id, bay_number, bay_name, description, capacity, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.pool.execute(query, [
        warehouse_id,
        bay_number,
        bay_name,
        description,
        capacity,
        created_by
      ]);

      return { id: result.insertId, ...data };
    } catch (error) {
      console.error('BayModel.create() error:', error);
      throw error;
    }
  }

  // Update bay
  static async update(id, data) {
    try {
      const {
        bay_number,
        bay_name,
        description,
        capacity,
        is_active,
        updated_by
      } = data;

      const query = `
        UPDATE ${this.tableName}
        SET bay_number = ?, bay_name = ?, description = ?, capacity = ?, is_active = ?, updated_by = ?
        WHERE id = ?
      `;

      await db.pool.execute(query, [
        bay_number,
        bay_name,
        description,
        capacity,
        is_active,
        updated_by,
        id
      ]);

      return await this.getById(id);
    } catch (error) {
      console.error('BayModel.update() error:', error);
      throw error;
    }
  }

  // Soft delete bay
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
      console.error('BayModel.delete() error:', error);
      throw error;
    }
  }

  // Check if bay number exists in warehouse
  static async bayNumberExists(warehouseId, bayNumber, excludeId = null) {
    try {
      let query = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE warehouse_id = ? AND bay_number = ? AND deleted_at IS NULL`;
      const params = [warehouseId, bayNumber];

      if (excludeId) {
        query += ' AND id != ?';
        params.push(excludeId);
      }

      const [rows] = await db.pool.execute(query, params);
      return rows[0].count > 0;
    } catch (error) {
      console.error('BayModel.bayNumberExists() error:', error);
      throw error;
    }
  }
}

module.exports = BayModel;
