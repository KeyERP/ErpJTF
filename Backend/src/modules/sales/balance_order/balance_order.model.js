const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("balance_orders", {
    table: "balance_orders",
    safeOmit: ["customer_name", "customer_tin", "customer_address", "customer_email", "customer_tel"],
    autoGen: { field: "bo_number", prefix: "BO-", padding: 6 },
    withAudit: false
});
