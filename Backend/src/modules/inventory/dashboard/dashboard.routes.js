const express = require("express");
const router = express.Router();
const dashboardController = require("./dashboard.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.use(verifyToken);

router.get("/stats", dashboardController.getDashboardStats);

module.exports = router;
