const express = require("express");
const router = express.Router();
const controller = require("./accounts-finance.controller");

// Customer accounts routes
router.get("/customers-summary", controller.getCustomersSummary);
router.get("/customer-payments", controller.getCustomerPayments);
router.get("/customer-invoices/:customerId", controller.getCustomerInvoices);
router.post("/customer-payments", controller.createCustomerPayment);

// Supplier accounts routes
router.get("/suppliers-summary", controller.getSuppliersSummary);
router.get("/supplier-payments", controller.getSupplierPayments);
router.post("/supplier-payments", controller.createSupplierPayment);

// Retail sales routes
router.use("/retail-sales", require("./retail-sales/retail-sales.routes"));

module.exports = router;
