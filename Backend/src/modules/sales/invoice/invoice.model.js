const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("invoice", {
    table: "invoice",
    safeOmit: [],
    autoGen: { field: "invoice_number", prefix: "INV-", padding: 6 }
});
