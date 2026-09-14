const express = require('express');
const router = express.Router();
const authMiddleware = require('../../middlewares/auth.middleware');
const ForecastController = require('./forecast.controller');

// All routes are protected
router.use(authMiddleware);

// Get list of forecasts (with optional filters)
router.get('/', ForecastController.getForecasts);

// Generate / Get system suggestions for a specific period (e.g., YYYY-MM)
router.get('/suggestions', ForecastController.getSuggestions);

// Generate/Update planner manual entries
router.post('/', ForecastController.saveForecast);

// Review multiple forecasts and lock the final_adjusted_qty
router.put('/review', ForecastController.reviewForecasts);

// Approve forecasts (convert to procurement/production)
router.post('/approve', ForecastController.approveForecasts);

// --- SEPARATED REQUEST WORKFLOW ---
router.get('/requests', ForecastController.getAllRequests);
router.get('/requests/:id', ForecastController.getRequestById);
router.post('/requests', ForecastController.createRequest);
router.post('/requests/:id/approve', ForecastController.approveRequest);

module.exports = router;
