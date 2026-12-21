const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("stock_adjustments", {
    table: "stock_adjustments",
    safeOmit: [],
    autoGen: { field: "adjustment_number", prefix: "ADJ-", padding: 6 },
    withAudit: true
});
