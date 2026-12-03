const express = require("express");
const router = express.Router();
const issueController = require("./issue.controller");
const verifyToken = require("../../../middlewares/auth.middleware");

router.post("/", verifyToken, issueController.createIssue);
router.post("/:id/approve", verifyToken, issueController.approveIssue);
router.get("/", verifyToken, issueController.getAllIssues);
router.get("/:id", verifyToken, issueController.getIssueById);

module.exports = router;
