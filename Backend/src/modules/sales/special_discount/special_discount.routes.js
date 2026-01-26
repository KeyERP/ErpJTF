const express = require("express");
const router = express.Router();
const SpecialDiscountController = require("./special_discount.controller");

router.get("/", SpecialDiscountController.list);
router.get("/customer/:customerId", SpecialDiscountController.getCustomerDiscounts);
router.get("/:id", SpecialDiscountController.getById);
router.post("/", SpecialDiscountController.create);
router.put("/:id", SpecialDiscountController.update);
router.delete("/:id", SpecialDiscountController.remove);

module.exports = router;
