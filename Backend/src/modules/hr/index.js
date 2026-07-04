const express = require("express");
const payrollRoutes = require("./payroll/payroll.routes");
const attendanceRoutes = require("./attendance/attendance.routes");

const router = express.Router();

router.use("/payroll", payrollRoutes);
router.use("/attendance", attendanceRoutes);

module.exports = router;
