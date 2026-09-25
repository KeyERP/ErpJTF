const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("stock_conversions", {
    table: "stock_conversions",
    autoGen: { field: "conversion_number", prefix: "SC-", padding: 5 },
    withSoftDelete: false,
    withAudit: true
});
