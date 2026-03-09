const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("delivery_orders", {
    table: "delivery_orders",
    safeOmit: [],
    autoGen: { field: "do_number", prefix: "DO-", padding: 6 },
    withAudit: false
});
