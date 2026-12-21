const express = require("express");
const router = express.Router();
const controller = require("./proforma_invoice.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.get("/", verifyToken, controller.list);
router.get("/:id", verifyToken, controller.getById);
router.post("/", verifyToken, controller.create);
router.put("/:id", verifyToken, controller.update);
router.post("/:id/email", verifyToken, controller.sendEmailTrigger);
router.delete("/:id", verifyToken, controller.remove);

module.exports = router;
