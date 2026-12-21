const express = require("express");
const router = express.Router();
const controller = require("./retail-sales.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

// Retail Sales API Routes
router.get("/summary", verifyToken, controller.getRetailSummary);
router.get("/pos-items", verifyToken, controller.getRetailPosItems);
router.post("/checkout", verifyToken, controller.createRetailInvoice);
router.get("/invoices", verifyToken, controller.getRetailInvoices);
router.post("/invoices/:id/cancel", verifyToken, controller.cancelRetailInvoice);
router.put("/stock-items/:id/price", verifyToken, controller.updateRetailStockPrice);
router.get("/stock-balances", verifyToken, controller.getRetailStockBalances);
router.get("/suppliers", verifyToken, controller.getRetailSuppliers);
router.get("/grn", verifyToken, controller.getRetailGRN);
router.post("/grn", verifyToken, controller.createRetailGRN);
router.get("/returns", verifyToken, controller.getRetailReturns);
router.get("/adjustments", verifyToken, controller.getRetailAdjustments);
router.post("/adjustments", verifyToken, controller.createRetailAdjustment);

module.exports = router;
