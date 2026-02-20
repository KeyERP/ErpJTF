const express = require("express");
const router = express.Router();
const controller = require("./invoice.controller");

router.get("/", controller.list);
router.get("/:id", controller.getById);
router.get("/pending/:id", controller.getPendingItems);
router.post("/:id/email", controller.sendEmailTrigger);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.post("/:id/post", controller.post); // IRD Posting
router.delete("/:id", controller.remove);

module.exports = router;
