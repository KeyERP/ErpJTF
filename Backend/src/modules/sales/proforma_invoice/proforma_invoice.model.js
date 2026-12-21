const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("proforma_invoices", {
    table: "proforma_invoices",
    safeOmit: ["items", "applied_taxes", "customer_address", "customer_email", "customer_tel", "customer_tin", "creator_name", "created_by_name"],
    autoGen: { field: "proforma_number", prefix: "PI-", padding: 6 },
    withAudit: true
});
