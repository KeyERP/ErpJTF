const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("balance_order_items", {
    table: "balance_order_items",
    safeOmit: ["item_name"],
    withAudit: false
});
