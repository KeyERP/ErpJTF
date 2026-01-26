const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("invoice_items", {
    table: "invoice_items",
    safeOmit: [],
    withAudit: false
});
