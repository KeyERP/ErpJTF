const express = require("express");
const router = express.Router();
const SalesOrderController = require("./sales_order.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.get("/", verifyToken, SalesOrderController.list);
router.get("/:id", verifyToken, SalesOrderController.getById);
router.post("/", verifyToken, SalesOrderController.create);
router.put("/:id", verifyToken, SalesOrderController.update);
router.delete("/:id", verifyToken, SalesOrderController.remove);

module.exports = router;
