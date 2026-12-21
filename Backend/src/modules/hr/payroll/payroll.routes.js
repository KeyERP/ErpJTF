const express = require("express");
const controller = require("./payroll.controller");
// Assuming there is an auth middleware in the shared directory
// const { protect } = require("../../auth/auth.middleware");

const router = express.Router();

// Add 'protect' middleware if authentication is required
// router.use(protect);

// Payroll Structure Routes
router.get("/structure/employee/:employeeId", controller.getStructureByEmployee);
router.post("/structure", controller.createOrUpdateStructure);

// Salary Slip Routes
router.get("/slip", controller.listSlips);
router.get("/slip/:id", controller.getSlipById);
router.get("/slip/employee/:employeeId", controller.getSlipsByEmployee);
router.post("/slip/generate", controller.generateSlip);
router.patch("/slip/:id/status", controller.updateSlipStatus);

module.exports = router;
