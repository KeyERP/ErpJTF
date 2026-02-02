const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("customer_payment_updates", {
    table: "customer_payment_updates",
    safeOmit: [],
    autoGen: { field: "payment_code", prefix: "PAY-", padding: 5 },
    withAudit: false
});
