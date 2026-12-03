const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("stock_adjustment_items", {
    table: "stock_adjustment_items",
    safeOmit: [],
    withAudit: false,
    withSoftDelete: false
});
