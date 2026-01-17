const express = require("express");
const router = express.Router();
const DeliveryOrderController = require("./delivery_order.controller");

router.get("/", DeliveryOrderController.getAll);
router.get("/:id", DeliveryOrderController.getById);
router.post("/", DeliveryOrderController.create);
router.put("/:id", DeliveryOrderController.update);
router.delete("/:id", DeliveryOrderController.delete);

module.exports = router;
