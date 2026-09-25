const express = require("express");
const router = express.Router();
const verifyToken = require("../../../middlewares/auth.middleware");
const DeliveryOrderController = require("./delivery_order.controller");

router.use(verifyToken);

router.get("/", DeliveryOrderController.list);
router.get("/:id", DeliveryOrderController.getById);
router.post("/", DeliveryOrderController.create);
router.post("/:id/email", DeliveryOrderController.sendEmailTrigger);
router.put("/:id/logistics", DeliveryOrderController.updateLogistics);
router.put("/:id", DeliveryOrderController.update);
router.delete("/:id", DeliveryOrderController.remove);

module.exports = router;
