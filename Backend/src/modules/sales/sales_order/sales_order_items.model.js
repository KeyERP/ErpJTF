const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("sales_order_items", {
    table: "sales_order_items",
    safeOmit: [],
    withAudit: false
});
