const express = require("express");
const router = express.Router();
const adjustmentController = require("./adjustment.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.use(verifyToken);

router.post("/", adjustmentController.createAdjustment);
router.post("/:id/approve", adjustmentController.approveAdjustment);
router.get("/", adjustmentController.getAllAdjustments);
router.get("/:id", adjustmentController.getAdjustmentById);

module.exports = router;
