const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("stock_transfer_items", {
    table: "stock_transfer_items",
    safeOmit: [],
    withAudit: false,
    withSoftDelete: false
});
