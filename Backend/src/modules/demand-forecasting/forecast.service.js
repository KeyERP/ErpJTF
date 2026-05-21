const db = require('../../config/db');

class ForecastService {
  /**
   * Get all forecasts with optional filters
   */
  static async getForecasts(filters = {}) {
    let query = `
      SELECT df.*, 
             si.description as item_name,
             si.unit as uom,
             w.warehouse_name
      FROM demand_forecasts df
      LEFT JOIN stock_items si ON df.item_id = si.id
      LEFT JOIN warehouses w ON df.warehouse_id = w.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.period) {
      query += ` AND df.forecast_period = ?`;
      params.push(filters.period);
    }
    if (filters.status) {
      query += ` AND df.status = ?`;
      params.push(filters.status);
    }

    query += ` ORDER BY df.updated_at DESC`;

    const [rows] = await db.query(query, params);
    return rows;
  }

  /**
   * Generate suggestions for a specific period
   * It calculates historical consumption, reorder levels, etc.
   */
  static async generateSuggestions(period) {
    // 1. Check if forecasts already exist for this period
    const existing = await this.getForecasts({ period });
    if (existing.length > 0) {
      return existing; // Return existing drafts/records instead of regenerating
    }

    // 2. Fetch basis data: items, reorder levels, stock balances
    const basisQuery = `
      SELECT 
        si.id as item_id, 
        si.description as item_name,
        si.unit as uom,
        COALESCE(si.re_order_level, 0) as reorder_level_qty,
        sb.warehouse_id,
        w.warehouse_name,
        COALESCE(sb.qty_on_hand, 0) as current_stock
      FROM stock_items si
      JOIN stock_balances sb ON si.id = sb.item_id
      LEFT JOIN warehouses w ON sb.warehouse_id = w.id
      WHERE si.is_active = 1
    `;
    const [basisData] = await db.query(basisQuery);

    // If no stock balances exist, we might want to just fetch all items and default warehouse=1
    // but typically forecasting is done for items that have a presence in warehouses.
    
    // We'll mock historical consumption and customer demand for the sake of the exercise
    // In a real app, this would be computed by aggregating `stock_transactions` and `sales_orders`
    const suggestions = basisData.map(item => {
      // Detect if it's a yearly period (e.g. "2026") vs monthly (e.g. "2026-04" or "2026-M04")
      const isYearly = period.length === 4 && !isNaN(Number(period));
      const scale = isYearly ? 12 : 1;

      // Mocking some past consumption logic using ID for determinism during dev
      const past_consumption_qty = ((item.item_id * 10) % 150) * scale; 
      const customer_demand_qty = ((item.item_id * 5) % 100) * scale;
      
      // Suggested = Past Consumption + Customer Demand + (Reorder Level - Current Stock if > 0)
      let suggestion = past_consumption_qty + customer_demand_qty;
      if (item.current_stock < (item.reorder_level_qty * scale)) {
          suggestion += ((item.reorder_level_qty * scale) - item.current_stock);
      }

      return {
        item_id: item.item_id,
        warehouse_id: item.warehouse_id,
        item_name: item.item_name,
        uom: item.uom,
        warehouse_name: item.warehouse_name,
        forecast_period: period,
        past_consumption_qty,
        reorder_level_qty: item.reorder_level_qty,
        customer_demand_qty,
        planner_manual_qty: 0,
        system_suggested_qty: suggestion,
        final_adjusted_qty: suggestion,
        current_stock: item.current_stock,
        pending_po_qty: 0,
        pending_wo_qty: 0,
        status: 'Draft',
        remarks: ''
      };
    });

    return suggestions;
  }

  /**
   * Save planner manual inputs
   */
  static async saveForecasts(period, forecasts, userId) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      for (const fc of forecasts) {
        // Upsert logic
        const query = `
          INSERT INTO demand_forecasts 
            (forecast_period, item_id, warehouse_id, 
             past_consumption_qty, reorder_level_qty, customer_demand_qty,
             planner_manual_qty, system_suggested_qty, final_adjusted_qty,
             current_stock, pending_po_qty, pending_wo_qty, status, remarks,
             created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?, ?)
          ON DUPLICATE KEY UPDATE
             planner_manual_qty = VALUES(planner_manual_qty),
             final_adjusted_qty = VALUES(final_adjusted_qty),
             remarks = VALUES(remarks),
             updated_by = ?
        `;

        // The final_adjusted_qty usually = system_suggested_qty + planner_manual_qty
        const finalQty = Number(fc.system_suggested_qty || 0) + Number(fc.planner_manual_qty || 0);

        await connection.query(query, [
          period, fc.item_id, fc.warehouse_id,
          fc.past_consumption_qty || 0, fc.reorder_level_qty || 0, fc.customer_demand_qty || 0,
          fc.planner_manual_qty || 0, fc.system_suggested_qty || 0, finalQty,
          fc.current_stock || 0, fc.pending_po_qty || 0, fc.pending_wo_qty || 0,
          fc.remarks || '', userId, userId
        ]);
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Review and mark as Pending Approval
   */
  static async reviewForecasts(period, updates, userId) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      for (const update of updates) {
        if (!update.id) continue;
        
        await connection.query(`
          UPDATE demand_forecasts 
          SET final_adjusted_qty = ?, status = 'Pending Approval', updated_by = ?
          WHERE id = ? AND status = 'Draft'
        `, [update.final_adjusted_qty, userId, update.id]);
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Approve or Reject forecasts
   */
  static async approveForecasts(forecastIds, action, remarks, userId) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      let targetStatus = 'Draft';
      if (action === 'Approved') targetStatus = 'Approved';
      if (action === 'Rejected') targetStatus = 'Rejected';
      if (action === 'Converted') targetStatus = 'Converted';

      for (const id of forecastIds) {
        await connection.query(`
          UPDATE demand_forecasts 
          SET status = ?, remarks = CONCAT(IFNULL(remarks, ''), '\n', ?), approved_by = ?, updated_by = ?
          WHERE id = ?
        `, [targetStatus, `[${action}]: ${remarks || ''}`, userId, userId, id]);

        await connection.query(`
          INSERT INTO demand_forecast_approvals (forecast_id, action, action_by, comments)
          VALUES (?, ?, ?, ?)
        `, [id, action.toUpperCase(), userId, remarks || '']);
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = ForecastService;
