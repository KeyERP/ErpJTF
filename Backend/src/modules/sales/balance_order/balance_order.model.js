const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("balance_orders", {
    table: "balance_orders",
    safeOmit: [],
    autoGen: { field: "bo_number", prefix: "BO-", padding: 6 },
    withAudit: false
});
