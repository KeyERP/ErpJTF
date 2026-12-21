const express = require("express");
const router = express.Router();
const controller = require("./supplier_payments.controller");

// Existing CRUD routes
router.get("/", controller.list);
router.get("/:id", controller.getById);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);

// New supplier‑payment endpoints
router.post("/payments", controller.createPayment);
router.get("/suppliers/:supplierId/outstanding", controller.getSupplierOutstanding);
router.get("/suppliers/:supplierId/outstanding/po/:poId", controller.getSupplierOutstandingByPO);
router.get("/suppliers/:supplierId/payments", controller.listPaymentsBySupplier);
router.get("/suppliers/:supplierId/payments/summary", controller.getSupplierSummary);

module.exports = router;
