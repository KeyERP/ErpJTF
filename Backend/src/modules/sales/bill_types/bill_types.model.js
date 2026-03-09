const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("bill_types", {
    table: "bill_types",
    safeOmit: [],
    autoGen: { field: "billtype_code", prefix: "BT-", padding: 4 },
    withAudit: false
});
