const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_scraps", {
    table: "production_scraps",
    autoGen: { field: "scrap_number", prefix: "SCR-", padding: 5 },
    withSoftDelete: false,
    withAudit: true
});
