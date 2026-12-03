const express = require("express");
const router = express.Router();
const internalIssueController = require("./internal_issue.controller");

router.post("/", internalIssueController.createInternalIssue);
router.get("/", internalIssueController.getAllInternalIssues);
router.get("/:id", internalIssueController.getInternalIssueById);

module.exports = router;
