const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("invoice", {
    table: "invoice",
    safeOmit: ["items", "applied_taxes", "crm_request_id", "customer_name", "customer_tin", "customer_address", "customer_email", "customer_tel", "creator_name"],
    // autoGen removed: Implementing custom IRD compliant invoice numbering (QQQQ_Month_Sequence) in controller
    // autoGen: { field: "invoice_number", prefix: "INV-", padding: 6 }
    withAudit: false
});
