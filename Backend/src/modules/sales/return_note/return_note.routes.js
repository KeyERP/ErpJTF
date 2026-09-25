const express = require("express");
const router = express.Router();
const verifyToken = require("../../../middlewares/auth.middleware");
const ReturnNoteController = require("./return_note.controller");

router.use(verifyToken);

router.get("/", ReturnNoteController.list);
router.get("/:id", ReturnNoteController.getById);
router.post("/", ReturnNoteController.create);
router.put("/:id", ReturnNoteController.update);
router.delete("/:id", ReturnNoteController.remove);

module.exports = router;
