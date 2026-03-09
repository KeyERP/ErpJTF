const express = require("express");
const router = express.Router();
const transferController = require("./transfer.controller");

router.post("/", transferController.createTransfer);
router.post("/:id/send", transferController.sendTransfer);
router.post("/:id/receive", transferController.receiveTransfer);
router.get("/", transferController.getAllTransfers);

module.exports = router;
