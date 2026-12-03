const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("stock_transfers", {
    table: "stock_transfers",
    safeOmit: [],
    autoGen: { field: "transfer_number", prefix: "TRN-", padding: 6 },
    withAudit: true
});
