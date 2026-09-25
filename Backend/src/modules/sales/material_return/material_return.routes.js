const express = require("express");
const router = express.Router();
const verifyToken = require("../../../middlewares/auth.middleware");
const controller = require("./material_return.controller");

router.use(verifyToken);

router.get("/", controller.list);
router.get("/:id", controller.getById);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
