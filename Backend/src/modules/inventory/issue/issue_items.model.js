const BaseModel = require("../../master/_shared/base.model");
module.exports = new BaseModel("inventory_issue_items", {
    table: "inventory_issue_items",
    withAudit: false,
    withSoftDelete: false
});
