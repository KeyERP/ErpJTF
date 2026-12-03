const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_material_requests", {
    table: "production_material_requests",
    autoGen: { field: "mr_number", prefix: "MR-", padding: 4 },
    withSoftDelete: true,
    withAudit: true
});
