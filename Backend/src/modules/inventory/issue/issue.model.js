const BaseModel = require("../../master/_shared/base.model");
module.exports = new BaseModel("inventory_issues", {
    table: "inventory_issues",
    autoGen: { field: "issue_number", prefix: "ISS-", padding: 4 },
    withSoftDelete: false,
    withAudit: false
});
