const express = require("express");
const router = express.Router();

const jobOrderRoutes = require("./job_order/job_order.routes");
const materialRequestRoutes = require("./material_request/material_request.routes");
const internalIssueRoutes = require("./internal_issue/internal_issue.routes");
const fgrnRoutes = require("./fgrn/fgrn.routes");
const stockConversionRoutes = require("./stock_conversion/stock_conversion.routes");
const scrapRoutes = require("./scrap/scrap.routes");
const damagedGoodsRoutes = require("./damaged_goods/damaged_goods.routes");

router.use("/job-orders", jobOrderRoutes);
router.use("/material-requests", materialRequestRoutes);
router.use("/internal-issues", internalIssueRoutes);
router.use("/fgrns", fgrnRoutes);
router.use("/stock-conversions", stockConversionRoutes);
router.use("/scraps", scrapRoutes);
router.use("/damaged-goods", damagedGoodsRoutes);

module.exports = router;
