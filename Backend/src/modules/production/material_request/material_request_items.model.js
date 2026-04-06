const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_material_request_items", {
    table: "production_material_request_items",
    withSoftDelete: false,
    withAudit: false
});
