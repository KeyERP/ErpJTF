const express = require("express");
const controller = require("./attendance.controller");

const router = express.Router();

// Attendance Logs
router.get("/", controller.list);
router.get("/:id", controller.getById);
router.get("/employee/:employeeId", controller.getAttendanceByEmployee);
router.post("/log", controller.logAttendance); // Intended for fingerprint machine integration / manual entry
router.delete("/:id", controller.remove);

module.exports = router;
