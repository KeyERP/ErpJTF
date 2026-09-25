const express = require("express");
const router = express.Router();
const verifyToken = require("../../../middlewares/auth.middleware");
const BalanceOrderController = require("./balance_order.controller");

router.use(verifyToken);

router.get("/", BalanceOrderController.list);
router.get("/pending/:id", BalanceOrderController.getPendingItems);
router.get("/:id", BalanceOrderController.getById);
router.post("/", BalanceOrderController.create);
router.post("/:id/email", BalanceOrderController.sendEmailTrigger);
router.put("/:id", BalanceOrderController.update);
router.delete("/:id", BalanceOrderController.remove);

module.exports = router;
