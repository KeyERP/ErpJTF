const express = require("express");
const router = express.Router();
const wmsController = require("./wms.controller");
const verifyToken = require("../../middlewares/auth.middleware");

// Protect all WMS routes with auth token validation
router.use(verifyToken);

router.post("/warehouses", wmsController.createWarehouse);
router.get("/warehouses/:id/layout", wmsController.getWarehouseLayout);
router.post("/transactions/receive", wmsController.receiveGoods);
router.post("/transactions/issue", wmsController.issueGoods);
router.post("/transactions/control", wmsController.processControl);
router.get("/transactions", wmsController.getTransactions);
router.get("/balances", wmsController.getBalances);

module.exports = router;
