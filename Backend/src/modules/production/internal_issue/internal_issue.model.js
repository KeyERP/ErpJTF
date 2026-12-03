const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_internal_issues", {
    table: "production_internal_issues",
    autoGen: { field: "iid_number", prefix: "IID-", padding: 4 },
    withSoftDelete: false,
    withAudit: true
});
