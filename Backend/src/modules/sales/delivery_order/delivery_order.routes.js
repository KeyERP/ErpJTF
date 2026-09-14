const express = require("express");
const router = express.Router();
const DeliveryOrderController = require("./delivery_order.controller");

router.get("/", DeliveryOrderController.list);
router.get("/:id", DeliveryOrderController.getById);
router.post("/", DeliveryOrderController.create);
router.post("/:id/email", DeliveryOrderController.sendEmailTrigger);
router.put("/:id", DeliveryOrderController.update);
router.delete("/:id", DeliveryOrderController.remove);

module.exports = router;
