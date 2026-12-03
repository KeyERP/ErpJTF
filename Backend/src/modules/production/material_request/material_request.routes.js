const express = require("express");
const router = express.Router();
const materialRequestController = require("./material_request.controller");

router.post("/", materialRequestController.createMaterialRequest);
router.get("/", materialRequestController.getAllMaterialRequests);
router.get("/:id", materialRequestController.getMaterialRequestById);

module.exports = router;
