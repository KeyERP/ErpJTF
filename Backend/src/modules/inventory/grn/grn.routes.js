const express = require("express");
const router = express.Router();
const grnController = require("./grn.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.use(verifyToken);

router.post("/", grnController.createGRN);
router.get("/", grnController.getAllGRNs);
router.get("/:id", grnController.getGRNById);
router.put("/:id/status", grnController.updateGRNStatus);

module.exports = router;
