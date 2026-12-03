const express = require("express");
const router = express.Router();
const scrapController = require("./scrap.controller");
const authMiddleware = require("../../../middlewares/auth.middleware");

// Statistics & summaries
router.get("/stats", authMiddleware, scrapController.getStats);
router.get("/conversions", authMiddleware, scrapController.getAvailableConversions);

// CRUD
router.get("/", authMiddleware, scrapController.getAll);
router.get("/:id", authMiddleware, scrapController.getById);
router.post("/", authMiddleware, scrapController.create);
router.put("/:id", authMiddleware, scrapController.update);
router.delete("/:id", authMiddleware, scrapController.delete);

module.exports = router;
