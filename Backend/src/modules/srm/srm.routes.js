const express = require("express");
const router = express.Router();
const srmController = require("./srm.controller");
const verifyToken = require("../../middlewares/auth.middleware");

// Supplier Catalog
router.get("/catalog", verifyToken, srmController.getCatalog);

// Supply Requests
router.post("/requests", verifyToken, srmController.createRequest);
router.get("/requests", verifyToken, srmController.getRequests);
router.get("/requests/:id", verifyToken, srmController.getRequestDetails);
router.patch("/requests/:id/status", verifyToken, srmController.updateStatus);
router.post("/requests/:id/convert", verifyToken, srmController.convertRequestToOrder);

// Price Rules
router.get("/price-rules", verifyToken, srmController.getPriceRules);
router.post("/price-rules", verifyToken, srmController.createPriceRule);
router.patch("/price-rules/:id", verifyToken, srmController.updatePriceRule);
router.delete("/price-rules/:id", verifyToken, srmController.deletePriceRule);

// Catalog Items
router.patch("/catalog-items", verifyToken, srmController.updateCatalogItem);

module.exports = router;
