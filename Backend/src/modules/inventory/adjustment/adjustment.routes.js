const express = require("express");
const router = express.Router();
const adjustmentController = require("./adjustment.controller");

router.post("/", adjustmentController.createAdjustment);
router.post("/:id/approve", adjustmentController.approveAdjustment);
router.get("/", adjustmentController.getAllAdjustments);

module.exports = router;
