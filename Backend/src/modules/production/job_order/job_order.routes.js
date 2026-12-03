const express = require("express");
const router = express.Router();
const jobOrderController = require("./job_order.controller");
// const auth = require("../../../middlewares/auth"); // Assuming common auth middleware exists

router.post("/", jobOrderController.createJobOrder);
router.get("/", jobOrderController.getAllJobOrders);
router.get("/:id", jobOrderController.getJobOrderById);
router.patch("/:id/status", jobOrderController.updateJobOrderStatus);

module.exports = router;
