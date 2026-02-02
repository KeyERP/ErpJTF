const express = require('express');
const router = express.Router();
const ReportsController = require('./reports.controller');

// GET /api/reports/:domain/:reportType?filters...
// Example: /api/reports/sales/summary?startDate=...&endDate=...&format=pdf
router.get('/:domain/:reportType', ReportsController.getReport);

module.exports = router;
