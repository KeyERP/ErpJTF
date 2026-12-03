const express = require("express");
const router = express.Router();
const srmController = require("./srm.controller");
const verifyToken = require("../../middlewares/auth.middleware");

// All SRM routes require authentication
router.use(verifyToken);

// Catalog routes
router.get("/catalog", srmController.getCatalog);
router.post("/catalog/update", srmController.updateCatalogItem); // Admin only

// Supplier Request routes
router.post("/requests", srmController.submitRequest);
router.get("/requests", srmController.getRequests);
router.get("/requests/:id", srmController.getRequestDetails);
router.patch("/requests/:id/status", srmController.updateRequestStatus); // Admin only
router.post("/requests/:id/convert", srmController.convertRequestToPO); // Admin only

// Purchase Order routes
router.get("/pos", srmController.getPurchaseOrders);
router.post("/pos", srmController.createPurchaseOrder); // Admin only
router.get("/pos/active", srmController.getActivePOs);
router.get("/pos/:id", srmController.getPurchaseOrderDetails);
router.patch("/pos/:id/status", srmController.updatePurchaseOrderStatus); // Admin only

// Supplier Payments routes
router.use("/supplier-payments", require("./supplier_payments/supplier_payments.routes"));

module.exports = router;
