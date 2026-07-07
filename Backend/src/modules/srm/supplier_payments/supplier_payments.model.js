const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("supplier_payments", {
    table: "supplier_payments",
    safeOmit: [],
    autoGen: { field: "payment_code", prefix: "SUP-PAY-", padding: 5 },
    withAudit: false
});
