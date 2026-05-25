const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("grn_header", {
    table: "grn_header",
    safeOmit: ["supplier_name", "supplier_tin", "supplier_address", "supplier_email", "supplier_tel"],
    autoGen: { field: "grn_number", prefix: "GRN-", padding: 6 },
    withAudit: true
});
