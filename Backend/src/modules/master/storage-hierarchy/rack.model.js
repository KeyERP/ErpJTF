const db = require('../../../config/database');

class RackModel {
  static tableName = 'row_racks';

  static async getAll(rowId = null) {
    try {
      let query = `SELECT * FROM ${this.tableName} WHERE deleted_at IS NULL`;
      const params = [];

      if (rowId) {
        query += ' AND row_id = ?';
        params.push(rowId);
      }

      query += ' ORDER BY rack_number ASC';
      const [rows] = await db.pool.execute(query, params);
      return rows;
    } catch (error) {
      console.error('RackModel.getAll() error:', error);
      throw error;
    }
  }

  static async getById(id) {
    try {
      const [rows] = await db.pool.execute(
        `SELECT * FROM ${this.tableName} WHERE id = ? AND deleted_at IS NULL`,
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      console.error('RackModel.getById() error:', error);
      throw error;
    }
  }

  static async create(data) {
    try {
      const { row_id, rack_number, rack_name, description, capacity, created_by } = data;

      const query = `
        INSERT INTO ${this.tableName}
        (row_id, rack_number, rack_name, description, capacity, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.pool.execute(query, [
        row_id,
        rack_number,
        rack_name,
        description,
        capacity,
        created_by
      ]);

      return { id: result.insertId, ...data };
    } catch (error) {
      console.error('RackModel.create() error:', error);
      throw error;
    }
  }

  static async update(id, data) {
    try {
      const { rack_number, rack_name, description, capacity, is_active, updated_by } = data;

      const query = `
        UPDATE ${this.tableName}
        SET rack_number = ?, rack_name = ?, description = ?, capacity = ?, is_active = ?, updated_by = ?
        WHERE id = ?
      `;

      await db.pool.execute(query, [
        rack_number,
        rack_name,
        description,
        capacity,
        is_active,
        updated_by,
        id
      ]);

      return await this.getById(id);
    } catch (error) {
      console.error('RackModel.update() error:', error);
      throw error;
    }
  }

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
      console.error('RackModel.delete() error:', error);
      throw error;
    }
  }

  static async rackNumberExists(rowId, rackNumber, excludeId = null) {
    try {
      let query = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE row_id = ? AND rack_number = ? AND deleted_at IS NULL`;
      const params = [rowId, rackNumber];

      if (excludeId) {
        query += ' AND id != ?';
        params.push(excludeId);
      }

      const [rows] = await db.pool.execute(query, params);
      return rows[0].count > 0;
    } catch (error) {
      console.error('RackModel.rackNumberExists() error:', error);
      throw error;
    }
  }
}

module.exports = RackModel;
