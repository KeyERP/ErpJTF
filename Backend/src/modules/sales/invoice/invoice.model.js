const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("invoice", {
    table: "invoice",
    safeOmit: ["items", "applied_taxes", "crm_request_id"],
    // autoGen removed: Implementing custom IRD compliant invoice numbering (QQQQ_Month_Sequence) in controller
    // autoGen: { field: "invoice_number", prefix: "INV-", padding: 6 }
    withAudit: false
});
