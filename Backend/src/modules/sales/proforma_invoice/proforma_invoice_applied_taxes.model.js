const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("proforma_invoice_applied_taxes", {
    table: "proforma_invoice_applied_taxes",
    withAudit: false,
    withSoftDelete: false
});
