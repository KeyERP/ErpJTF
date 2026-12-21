const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_fgrn_items", {
    table: "production_fgrn_items",
    withSoftDelete: false,
    withAudit: false
});
