const express = require("express");
const router = express.Router();
const AgentController = require("./agent.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

// Agent Self-Service Routes (Any authenticated agent)
router.get("/me/dashboard", verifyToken, AgentController.getMyDashboard);
router.get("/me/warehouses", verifyToken, AgentController.getMyWarehouses);

// Admin Monitoring Hub
router.get("/monitoring/stats", verifyToken, AgentController.getMonitoringStats);
router.get("/monitoring/activities", verifyToken, AgentController.getMonitoringActivities);

// Admin CRUD Routes
router.get("/", verifyToken, AgentController.list);
router.get("/:id", verifyToken, AgentController.getById);
router.post("/", verifyToken, AgentController.create);
router.put("/:id", verifyToken, AgentController.update);
router.delete("/:id", verifyToken, AgentController.remove);

module.exports = router;
