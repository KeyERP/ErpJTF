const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("customer_credit_limit_logs", {
    table: "customer_credit_limit_logs",
    safeOmit: [],
    withAudit: false
});
