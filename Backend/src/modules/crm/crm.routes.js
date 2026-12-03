const express = require("express");
const router = express.Router();
const crmController = require("./crm.controller");
const verifyToken = require("../../middlewares/auth.middleware");

// Public or Protected Catalog
router.get("/catalog", verifyToken, crmController.getCatalog);

// Purchase Requests
router.post("/requests", verifyToken, crmController.createRequest);
router.get("/requests", verifyToken, crmController.getRequests);
router.get("/requests/:id", verifyToken, crmController.getRequestDetails);
router.get("/order-tracking", verifyToken, crmController.getOrderTracking);
router.patch("/requests/:id/status", verifyToken, crmController.updateStatus);
router.post("/requests/:id/convert", verifyToken, crmController.convertRequestToOrder);

// Price Rules
router.get("/price-rules", verifyToken, crmController.getPriceRules);
router.post("/price-rules", verifyToken, crmController.createPriceRule);
router.patch("/price-rules/:id", verifyToken, crmController.updatePriceRule);
router.delete("/price-rules/:id", verifyToken, crmController.deletePriceRule);

// Catalog Items
router.patch("/catalog-items", verifyToken, crmController.updateCatalogItem);

module.exports = router;
