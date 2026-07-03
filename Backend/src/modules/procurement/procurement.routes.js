const express = require('express');
const router = express.Router();
const ProcurementController = require('./procurement.controller');
const authMiddleware = require('../../middlewares/auth.middleware');

router.use(authMiddleware);

// Evaluation Criteria
router.get('/criteria', ProcurementController.getEvaluationCriteria);
router.post('/criteria', ProcurementController.addEvaluationCriteria);
router.put('/criteria/:id', ProcurementController.updateEvaluationCriteria);
router.delete('/criteria/:id', ProcurementController.deleteEvaluationCriteria);

// PRF Routes
router.get('/pending-requests', ProcurementController.getPendingRequests);
router.post('/prf', ProcurementController.createPRF);
router.get('/prf', ProcurementController.getPRFs);
router.get('/prf/:id', ProcurementController.getPRFById);
router.post('/prf/:id/approve', ProcurementController.approvePRF);
router.post('/prf/:id/convert-to-rfq', ProcurementController.convertToRFQ);
router.post('/prf/:id/create-po', ProcurementController.createPOFromPRF); // Sole agent

// Supplier lookup for procurement
router.get('/suppliers', ProcurementController.getSuppliers);

// RFQ Routes
router.get('/rfq', ProcurementController.getRFQs);
router.get('/rfq/:id', ProcurementController.getRFQById);
router.post('/rfq/:id/approve', ProcurementController.approveRFQ);
router.post('/rfq/:id/evaluate', ProcurementController.evaluateRFQ);
router.post('/rfq/:id/generate-pos', ProcurementController.createPOsFromRFQ);
router.post('/rfq/:id/send-email', ProcurementController.sendRFQEmail);
router.post('/rfq/:id/suppliers', ProcurementController.addSupplierToRFQ);
router.delete('/rfq/:id/suppliers/:supplier_id', ProcurementController.removeSupplierFromRFQ);

module.exports = router;
