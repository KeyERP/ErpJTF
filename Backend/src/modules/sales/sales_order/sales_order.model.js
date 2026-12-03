const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("sales_orders", {
    table: "sales_orders",
    safeOmit: ["items", "customer_name", "customer_tin", "customer_address", "customer_email", "customer_tel", "creator_name", "invoice_number"],
    autoGen: { field: "sales_order_number", prefix: "SO-", padding: 6 },
    withAudit: false
});
