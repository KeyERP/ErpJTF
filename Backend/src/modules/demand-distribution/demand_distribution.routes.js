const express = require("express");
const router = express.Router();
const demandController = require("./demand_distribution.controller");
const verifyToken = require("../../middlewares/auth.middleware");

// All routes require authentication
router.use(verifyToken);

// Request routes
router.get("/items-summary", demandController.getItemsSummary);
router.get("/requests/approved", demandController.getApprovedRequests);
router.get("/requests", demandController.getAllRequests);
router.get("/requests/:id", demandController.getRequestDetails);
router.post("/requests", demandController.createRequest);
router.put("/requests/:id/approve", demandController.approveRequest);

// Distribution tracking pipeline
router.get("/tracking", demandController.getTrackingPipeline);

// Distribution routes (legacy)
router.get("/distributions", demandController.getAllDistributions);
router.post("/distributions", demandController.createDistribution);

module.exports = router;
