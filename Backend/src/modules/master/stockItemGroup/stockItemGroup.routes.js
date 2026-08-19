const express = require("express");
const router = express.Router();
const c = require("./stockItemGroup.controller");

router.get("/tree", c.tree);
router.get("/", c.list);
router.get("/:id", c.getById);
router.post("/", c.create);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

module.exports = router;
