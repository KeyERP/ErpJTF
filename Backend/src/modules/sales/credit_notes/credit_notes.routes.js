const express = require("express");
const router = express.Router();
const controller = require("./credit_notes.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.get("/", verifyToken, controller.list);
router.get("/reference-docs", verifyToken, controller.getReferenceDocs);
router.get("/reference-items", verifyToken, controller.getReferenceItems);
router.get("/:id", verifyToken, controller.getById);
router.post("/", verifyToken, controller.create);
router.put("/:id", verifyToken, controller.update);
router.delete("/:id", verifyToken, controller.remove);
router.post("/:id/email", verifyToken, controller.sendEmailTrigger);

module.exports = router;

