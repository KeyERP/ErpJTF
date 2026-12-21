const express = require('express');
const router = express.Router();
const DistributionController = require('./distribution.controller');

router.get('/distributors', DistributionController.getDistributors);
router.get('/issues', DistributionController.getIssues);
router.post('/assign/:customerId', DistributionController.assignDistributor);
router.post('/issue', DistributionController.createIssue);
router.post('/generate-invoice/:issueId', DistributionController.generateInvoice);

module.exports = router;
