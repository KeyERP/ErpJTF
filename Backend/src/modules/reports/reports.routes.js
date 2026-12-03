const express = require('express');
const router = express.Router();
const ReportsController = require('./reports.controller');

// POST /api/reports/email
router.post('/email', ReportsController.emailReport);

// GET /api/reports/:domain/:reportType?filters...
// Example: /api/reports/sales/summary?startDate=...&endDate=...&format=pdf
// WMS endpoints follow the same pattern, e.g. /api/reports/wms/location_wise_stock
router.get('/:domain/:reportType', ReportsController.getReport);

module.exports = router;
