const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("grn_header", {
    table: "grn_header",
    safeOmit: [],
    autoGen: { field: "grn_number", prefix: "GRN-", padding: 6 },
    withAudit: true
});
