const express = require("express");
const router = express.Router();
const controller = require("./credit_limits.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.get("/", verifyToken, controller.list);
router.get("/:id", verifyToken, controller.getById);
router.post("/", verifyToken, controller.create);
router.put("/:id", verifyToken, controller.update);
router.delete("/:id", verifyToken, controller.remove);

module.exports = router;
