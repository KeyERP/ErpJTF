const db = require('../../config/database');

class LocationHierarchyUtil {
  /**
   * Get full hierarchy path for a shelf/location
   * Returns: { warehouse, bay, row, rack, shelf, location_code }
   */
  static async getFullHierarchy(shelfId) {
    try {
      const query = `
        SELECT
          w.id as warehouse_id,
          w.warehouse_number,
          w.warehouse_name,
          b.id as bay_id,
          b.bay_number,
          b.bay_name,
          r.id as row_id,
          r.row_number,
          r.row_name,
          rk.id as rack_id,
          rk.rack_number,
          rk.rack_name,
          rs.id as shelf_id,
          rs.shelf_number,
          rs.shelf_name
        FROM rack_shelves rs
        JOIN row_racks rk ON rs.rack_id = rk.id
        JOIN bay_rows r ON rk.row_id = r.id
        JOIN warehouse_bays b ON r.bay_id = b.id
        JOIN warehouses w ON b.warehouse_id = w.id
        WHERE rs.id = ? AND rs.deleted_at IS NULL
      `;

      const [rows] = await db.pool.execute(query, [shelfId]);
      return rows[0] || null;
    } catch (error) {
      console.error('LocationHierarchyUtil.getFullHierarchy() error:', error);
      throw error;
    }
  }

  /**
   * Format location code to standard format: WH-01-02-03-04-05
   */
  static formatLocationCode(warehouseNo, bayNo, rowNo, rackNo, shelfNo) {
    const pad = (num) => String(num || 0).padStart(2, '0');
    return `${pad(warehouseNo)}-${pad(bayNo)}-${pad(rowNo)}-${pad(rackNo)}-${pad(shelfNo)}`;
  }

  /**
   * Get location code from shelf hierarchy
   */
  static async getLocationCode(shelfId) {
    try {
      const hierarchy = await this.getFullHierarchy(shelfId);
      if (!hierarchy) return null;

      return this.formatLocationCode(
        hierarchy.warehouse_number,
        hierarchy.bay_number,
        hierarchy.row_number,
        hierarchy.rack_number,
        hierarchy.shelf_number
      );
    } catch (error) {
      console.error('LocationHierarchyUtil.getLocationCode() error:', error);
      throw error;
    }
  }

  /**
   * Get all shelves for a warehouse
   */
  static async getShelvesForWarehouse(warehouseId) {
    try {
      const query = `
        SELECT
          rs.id,
          w.warehouse_number,
          b.bay_number,
          r.row_number,
          rk.rack_number,
          rs.shelf_number,
          CONCAT(
            LPAD(w.warehouse_number, 2, '0'), '-',
            LPAD(b.bay_number, 2, '0'), '-',
            LPAD(r.row_number, 2, '0'), '-',
            LPAD(rk.rack_number, 2, '0'), '-',
            LPAD(rs.shelf_number, 2, '0')
          ) as location_code,
          rs.shelf_name,
          rs.capacity
        FROM rack_shelves rs
        JOIN row_racks rk ON rs.rack_id = rk.id
        JOIN bay_rows r ON rk.row_id = r.id
        JOIN warehouse_bays b ON r.bay_id = b.id
        JOIN warehouses w ON b.warehouse_id = w.id
        WHERE w.id = ? AND rs.deleted_at IS NULL
        ORDER BY w.warehouse_number, b.bay_number, r.row_number, rk.rack_number, rs.shelf_number
      `;

      const [rows] = await db.pool.execute(query, [warehouseId]);
      return rows;
    } catch (error) {
      console.error('LocationHierarchyUtil.getShelvesForWarehouse() error:', error);
      throw error;
    }
  }

  /**
   * Check if entire hierarchy exists and is valid
   */
  static async validateHierarchyPath(warehouseId, bayId, rowId, rackId, shelfId) {
    try {
      const query = `
        SELECT COUNT(*) as count
        FROM rack_shelves rs
        JOIN row_racks rk ON rs.rack_id = rk.id AND rk.id = ?
        JOIN bay_rows r ON rk.row_id = r.id AND r.id = ?
        JOIN warehouse_bays b ON r.bay_id = b.id AND b.id = ?
        JOIN warehouses w ON b.warehouse_id = w.id AND w.id = ?
        WHERE rs.id = ? AND rs.deleted_at IS NULL
      `;

      const [rows] = await db.pool.execute(query, [rackId, rowId, bayId, warehouseId, shelfId]);
      return rows[0].count > 0;
    } catch (error) {
      console.error('LocationHierarchyUtil.validateHierarchyPath() error:', error);
      throw error;
    }
  }
}

module.exports = LocationHierarchyUtil;
