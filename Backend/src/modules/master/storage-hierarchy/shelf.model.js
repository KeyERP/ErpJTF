const db = require('../../../config/database');

class ShelfModel {
  static tableName = 'rack_shelves';

  static async getAll(rackId = null) {
    try {
      let query = `SELECT * FROM ${this.tableName} WHERE deleted_at IS NULL`;
      const params = [];

      if (rackId) {
        query += ' AND rack_id = ?';
        params.push(rackId);
      }

      query += ' ORDER BY shelf_number ASC';
      const [rows] = await db.pool.execute(query, params);
      return rows;
    } catch (error) {
      console.error('ShelfModel.getAll() error:', error);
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
      console.error('ShelfModel.getById() error:', error);
      throw error;
    }
  }

  static async create(data) {
    try {
      const { rack_id, shelf_number, shelf_name, description, capacity, created_by } = data;

      const query = `
        INSERT INTO ${this.tableName}
        (rack_id, shelf_number, shelf_name, description, capacity, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      const [result] = await db.pool.execute(query, [
        rack_id,
        shelf_number,
        shelf_name,
        description,
        capacity,
        created_by
      ]);

      return { id: result.insertId, ...data };
    } catch (error) {
      console.error('ShelfModel.create() error:', error);
      throw error;
    }
  }

  static async update(id, data) {
    try {
      const { shelf_number, shelf_name, description, capacity, is_active, updated_by } = data;

      const query = `
        UPDATE ${this.tableName}
        SET shelf_number = ?, shelf_name = ?, description = ?, capacity = ?, is_active = ?, updated_by = ?
        WHERE id = ?
      `;

      await db.pool.execute(query, [
        shelf_number,
        shelf_name,
        description,
        capacity,
        is_active,
        updated_by,
        id
      ]);

      return await this.getById(id);
    } catch (error) {
      console.error('ShelfModel.update() error:', error);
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
      console.error('ShelfModel.delete() error:', error);
      throw error;
    }
  }

  static async shelfNumberExists(rackId, shelfNumber, excludeId = null) {
    try {
      let query = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE rack_id = ? AND shelf_number = ? AND deleted_at IS NULL`;
      const params = [rackId, shelfNumber];

      if (excludeId) {
        query += ' AND id != ?';
        params.push(excludeId);
      }

      const [rows] = await db.pool.execute(query, params);
      return rows[0].count > 0;
    } catch (error) {
      console.error('ShelfModel.shelfNumberExists() error:', error);
      throw error;
    }
  }
}

module.exports = ShelfModel;
