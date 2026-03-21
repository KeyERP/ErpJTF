const ForecastService = require('./forecast.service');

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
}

module.exports = ForecastController;
