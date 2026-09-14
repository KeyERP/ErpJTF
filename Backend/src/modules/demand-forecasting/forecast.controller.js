const ForecastService = require('./forecast.service');
const db = require("../../config/db");
const NumberingService = require("../../utils/numbering.service");

class ForecastController {
  
  // Get all forecasts
  static async getForecasts(req, res) {
    try {
      const { period, status } = req.query;
      const forecasts = await ForecastService.getForecasts({ period, status });
      res.json(forecasts);
    } catch (error) {
      console.error("Error in getForecasts:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // Get system suggestions for a given period
  static async getSuggestions(req, res) {
    try {
      const { period } = req.query;
      if (!period) return res.status(400).json({ error: "Period (e.g. 2026-M04) is required" });
      
      const suggestions = await ForecastService.generateSuggestions(period);
      res.json(suggestions);
    } catch (error) {
      console.error("Error in getSuggestions:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // Save/Update manual planner entries
  static async saveForecast(req, res) {
    try {
      const { period, forecasts } = req.body;
      const userId = req.user ? req.user.id : null;
      
      if (!period || !forecasts || !Array.isArray(forecasts)) {
        return res.status(400).json({ error: "Invalid data format" });
      }

      await ForecastService.saveForecasts(period, forecasts, userId);
      res.json({ message: "Forecasts saved successfully." });
    } catch (error) {
      console.error("Error in saveForecast:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // Review & Finalize (manager)
  static async reviewForecasts(req, res) {
    try {
      const { period, updates } = req.body;
      const userId = req.user ? req.user.id : null;
      
      if (!period || !updates || !Array.isArray(updates)) {
        return res.status(400).json({ error: "Invalid data format" });
      }

      await ForecastService.reviewForecasts(period, updates, userId);
      res.json({ message: "Forecasts marked as pending approval." });
    } catch (error) {
      console.error("Error in reviewForecasts:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // Approve
  static async approveForecasts(req, res) {
    try {
      const { forecastIds, action, remarks } = req.body; // action: Approved, Rejected
      const userId = req.user ? req.user.id : null;

      if (!forecastIds || !Array.isArray(forecastIds) || !action) {
        return res.status(400).json({ error: "Invalid approval data" });
      }

      await ForecastService.approveForecasts(forecastIds, action, remarks, userId);
      res.json({ message: `Forecasts ${action.toLowerCase()} successfully.` });
    } catch (error) {
      console.error("Error in approveForecasts:", error);
      res.status(500).json({ error: error.message });
    }
  }

  // --- NEW HEADER-ITEM REQUEST WORKFLOW (Separated) ---

  static async createRequest(req, res) {
    const connection = await db.getConnection();
    await connection.beginTransaction();
    try {
      const { items, notes, justification } = req.body;
      const userId = req.user.id;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, message: "Items are required" });
      }

      const requestNumber = await NumberingService.generateNextNumber('forecast_request', 'FCREQ', connection);

      const [headerResult] = await connection.query(
        "INSERT INTO forecast_requests (request_number, user_id, status, notes, justification, created_by) VALUES (?, ?, ?, ?, ?, ?)",
        [requestNumber, userId, 'Pending', notes || '', justification || '', userId]
      );

      const requestId = headerResult.insertId;

      for (const item of items) {
        await connection.query(
          "INSERT INTO forecast_request_items (request_id, item_id, quantity) VALUES (?, ?, ?)",
          [requestId, item.item_id, item.quantity]
        );
      }

      await connection.commit();
      res.status(201).json({ success: true, message: "Forecast request created successfully", requestId, requestNumber });
    } catch (error) {
      await connection.rollback();
      console.error("Error creating forecast request:", error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      connection.release();
    }
  }

  static async getAllRequests(req, res) {
    try {
      const query = `
        SELECT r.*, u.name as user_name 
        FROM forecast_requests r
        JOIN users u ON r.user_id = u.id
        WHERE r.deleted_at IS NULL
        ORDER BY r.created_at DESC
      `;
      const [requests] = await db.query(query);
      res.json({ success: true, data: requests });
    } catch (error) {
      console.error("Error fetching forecast requests:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  static async getRequestById(req, res) {
    try {
      const { id } = req.params;
      const [requests] = await db.query(`
        SELECT r.*, u.name as user_name 
        FROM forecast_requests r
        LEFT JOIN users u ON r.user_id = u.id
        WHERE r.id = ? AND r.deleted_at IS NULL
      `, [id]);

      if (requests.length === 0) {
        return res.status(404).json({ success: false, message: "Forecast request not found" });
      }

      const forecastRequest = requests[0];

      const [items] = await db.query(`
        SELECT ri.*, si.stock_number, si.description, si.unit
        FROM forecast_request_items ri
        LEFT JOIN stock_items si ON ri.item_id = si.id
        WHERE ri.request_id = ?
      `, [id]);

      forecastRequest.items = items;

      res.json({ success: true, data: forecastRequest });
    } catch (error) {
      console.error("Error fetching forecast request by id:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  }

  static async approveRequest(req, res) {
    const connection = await db.getConnection();
    await connection.beginTransaction();
    try {
      const { id } = req.params;
      const { type } = req.body; // 'Raw Material' or 'Procurement'
      const userId = req.user.id;

      if (!['Raw Material', 'Procurement'].includes(type)) {
        return res.status(400).json({ success: false, message: "Invalid type selection" });
      }

      const [requests] = await connection.query("SELECT * FROM forecast_requests WHERE id = ?", [id]);
      if (requests.length === 0) return res.status(404).json({ success: false, message: "Request not found" });
      const forecastRequest = requests[0];

      const [items] = await connection.query(`
        SELECT ri.*, si.description, si.stock_number, si.unit
        FROM forecast_request_items ri
        JOIN stock_items si ON ri.item_id = si.id
        WHERE ri.request_id = ?
      `, [id]);

      let linkedId = null;
      if (type === 'Raw Material') {
        const mrNumber = await NumberingService.generateNextNumber('material_request', 'MR', connection);
        const [mrResult] = await connection.query(
          "INSERT INTO production_material_requests (mr_number, status, remarks, created_by) VALUES (?, ?, ?, ?)",
          [mrNumber, 'Draft', `Approved from Forecast Request ${forecastRequest.request_number}`, userId]
        );
        linkedId = mrResult.insertId;

        for (const item of items) {
          await connection.query(
            "INSERT INTO production_material_request_items (mr_id, stock_item_id, description, uom, quantity) VALUES (?, ?, ?, ?, ?)",
            [linkedId, item.item_id, item.description, item.unit || 'PCS', item.quantity]
          );
        }
      } else {
        const srmNumber = await NumberingService.generateNextNumber('srm_request', 'SR', connection);
        const [srmResult] = await connection.query(
          "INSERT INTO srm2_requests (request_number, status, notes, created_by) VALUES (?, ?, ?, ?)",
          [srmNumber, 'Pending', `Approved from Forecast Request ${forecastRequest.request_number}. Justification: ${forecastRequest.justification}`, userId]
        );
        linkedId = srmResult.insertId;

        for (const item of items) {
          await connection.query(
            "INSERT INTO srm2_request_items (request_id, item_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)",
            [linkedId, item.item_id, item.quantity, 0, 0]
          );
        }
      }

      await connection.query(
        "UPDATE forecast_requests SET status = 'Approved', approved_request_type = ?, approved_at = NOW(), approved_by = ?, linked_document_id = ?, linked_document_type = ? WHERE id = ?",
        [type, userId, linkedId, type === 'Raw Material' ? 'Material Request' : 'Procurement Request', id]
      );

      await connection.commit();
      res.json({ success: true, message: `Forecast approved as ${type} request` });
    } catch (error) {
      await connection.rollback();
      console.error("Error approving forecast request:", error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      connection.release();
    }
  }
}

module.exports = ForecastController;
