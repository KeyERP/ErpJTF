const BaseModel = require("../master/_shared/base.model");

module.exports = new BaseModel("crm_purchase_requests", {
    table: "crm_purchase_requests",
    safeOmit: [],
    autoGen: { field: "request_number", prefix: "PR-", padding: 6 },
    withAudit: true
});
