const express = require("express");
const router = express.Router();
const ReturnNoteController = require("./return_note.controller");

router.get("/", ReturnNoteController.list);
router.get("/:id", ReturnNoteController.getById);
router.post("/", ReturnNoteController.create);
router.put("/:id", ReturnNoteController.update);
router.delete("/:id", ReturnNoteController.remove);

module.exports = router;
