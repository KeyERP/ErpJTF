const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("proforma_invoice_items", {
    table: "proforma_invoice_items",
    withAudit: false,
    withSoftDelete: false
});
