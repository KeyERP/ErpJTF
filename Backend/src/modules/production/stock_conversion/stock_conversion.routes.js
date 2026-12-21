const express = require("express");
const router = express.Router();
const stockConversionController = require("./stock_conversion.controller");
const authMiddleware = require("../../../middlewares/auth.middleware");

// Available stocks query for conversion
router.get("/available-stocks", authMiddleware, stockConversionController.getAvailableStocks);

// Standard CRUD routes
router.get("/", authMiddleware, stockConversionController.getAll);
router.get("/:id", authMiddleware, stockConversionController.getById);
router.post("/", authMiddleware, stockConversionController.create);
router.patch("/:id/status", authMiddleware, stockConversionController.updateStatus);

module.exports = router;
