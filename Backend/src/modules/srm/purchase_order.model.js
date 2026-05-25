const BaseModel = require("../master/_shared/base.model");

module.exports = new BaseModel("srm2_purchase_orders", {
    table: "srm2_purchase_orders",
    safeOmit: [],
    autoGen: { field: "po_number", prefix: "PO-", padding: 6 },
    withAudit: true
});
