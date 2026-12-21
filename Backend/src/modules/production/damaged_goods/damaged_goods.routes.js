const express = require("express");
const router = express.Router();
const damagedGoodsController = require("./damaged_goods.controller");
const authMiddleware = require("../../../middlewares/auth.middleware");

// Helpers & stats
router.get("/stats", authMiddleware, damagedGoodsController.getStats);
router.get("/job-orders", authMiddleware, damagedGoodsController.getJobOrdersAndBatches);

// Standard CRUD
router.get("/", authMiddleware, damagedGoodsController.getAll);
router.get("/:id", authMiddleware, damagedGoodsController.getById);
router.post("/", authMiddleware, damagedGoodsController.create);
router.put("/:id", authMiddleware, damagedGoodsController.update);
router.delete("/:id", authMiddleware, damagedGoodsController.delete);

module.exports = router;
