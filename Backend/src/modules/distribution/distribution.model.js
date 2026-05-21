const BaseModel = require("../master/_shared/base.model");

module.exports = new BaseModel("distribution_issue", {
    table: "distribution_issues",
    autoGen: { field: "issue_number", prefix: "DIS-", padding: 4 },
    withSoftDelete: false,
    withAudit: false
});
