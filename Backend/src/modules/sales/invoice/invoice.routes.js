const express = require("express");
const router = express.Router();
const controller = require("./invoice.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.get("/", verifyToken, controller.list);
router.get("/my-invoices", verifyToken, controller.listMyInvoices);
router.get("/:id", verifyToken, controller.getById);
router.get("/pending/:id", verifyToken, controller.getPendingItems);
router.post("/:id/email", verifyToken, controller.sendEmailTrigger);
router.post("/", verifyToken, controller.create);
router.put("/:id", verifyToken, controller.update);
router.post("/:id/post", verifyToken, controller.post); // IRD Posting
router.delete("/:id", verifyToken, controller.remove);

module.exports = router;
