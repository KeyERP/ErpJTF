const express = require("express");
const router = express.Router();

const jobOrderRoutes = require("./job_order/job_order.routes");
const materialRequestRoutes = require("./material_request/material_request.routes");
const internalIssueRoutes = require("./internal_issue/internal_issue.routes");
const fgrnRoutes = require("./fgrn/fgrn.routes");
const stockConversionRoutes = require("./stock_conversion/stock_conversion.routes");

router.use("/job-orders", jobOrderRoutes);
router.use("/material-requests", materialRequestRoutes);
router.use("/internal-issues", internalIssueRoutes);
router.use("/fgrns", fgrnRoutes);
router.use("/stock-conversions", stockConversionRoutes);

module.exports = router;
