const express = require("express");
const router = express.Router();
const fgrnController = require("./fgrn.controller");

router.post("/", fgrnController.createFGRN);
router.get("/", fgrnController.getAllFGRNs);
router.get("/:id", fgrnController.getFGRNById);

module.exports = router;
