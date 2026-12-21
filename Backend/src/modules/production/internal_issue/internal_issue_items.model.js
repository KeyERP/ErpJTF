const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_internal_issue_items", {
    table: "production_internal_issue_items",
    withSoftDelete: false,
    withAudit: false
});
