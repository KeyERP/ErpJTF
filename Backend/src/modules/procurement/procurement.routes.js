const express = require('express');
const router = express.Router();
const ProcurementController = require('./procurement.controller');
const authMiddleware = require('../../middlewares/auth.middleware');

// Optional: protect routes with authMiddleware
router.use(authMiddleware);

// PRF Routes
router.get('/pending-requests', ProcurementController.getPendingRequests);
router.post('/prf', ProcurementController.createPRF);
router.get('/prf', ProcurementController.getPRFs);
router.get('/prf/:id', ProcurementController.getPRFById);
router.post('/prf/:id/convert-to-rfq', ProcurementController.convertToRFQ);

// RFQ Routes
router.get('/rfq', ProcurementController.getRFQs);
router.get('/rfq/:id', ProcurementController.getRFQById);
router.post('/rfq/:id/evaluate', ProcurementController.evaluateRFQ);
router.post('/rfq/:id/send-email', ProcurementController.sendRFQEmail);

module.exports = router;
