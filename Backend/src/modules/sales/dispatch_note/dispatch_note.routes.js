const express = require("express");
const router = express.Router();
const DispatchNoteController = require("./dispatch_note.controller");

router.get("/", DispatchNoteController.list);
router.get("/:id", DispatchNoteController.getById);
router.post("/", DispatchNoteController.create);
router.put("/:id", DispatchNoteController.update);
router.delete("/:id", DispatchNoteController.remove);

module.exports = router;
