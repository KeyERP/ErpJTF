const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("stock_transactions", {
    table: "stock_transactions",
    safeOmit: [],
    withAudit: true
});
