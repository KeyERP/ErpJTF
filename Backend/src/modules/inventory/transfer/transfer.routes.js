const express = require("express");
const router = express.Router();
const transferController = require("./transfer.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.use(verifyToken);

router.post("/", transferController.createTransfer);
router.post("/:id/send", transferController.sendTransfer);
router.post("/:id/receive", transferController.receiveTransfer);
router.get("/", transferController.getAllTransfers);
router.get("/:id", transferController.getTransferById);

module.exports = router;
