const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("stock_balances", {
    table: "stock_balances",
    safeOmit: [],
    // Stock balances don't need a specific auto-gen number like documents
    withAudit: false
});
