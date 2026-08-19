const express = require("express");
const router = express.Router();
const c = require("./stockItem.controller");

router.get("/next-sequence", c.getNextSequence);
router.get("/", c.list);
router.get("/:id", c.getById);
router.post("/", c.create);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

module.exports = router;
