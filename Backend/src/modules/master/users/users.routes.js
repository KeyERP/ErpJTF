const express = require("express");
const router = express.Router();
const c = require("./users.controller");
const verifyToken = require("../../../middlewares/auth.middleware");
const { RBAC } = require("../../../middlewares/rbac.middleware");

// Apply Auth globally to this router
router.use(verifyToken);

// Strict Admin Only for Users Module
router.use(RBAC.isAdmin);

router.get("/", c.list);
router.get("/:id", c.getById);
router.post("/", c.create);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

module.exports = router;
