const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("credit_notes", {
    table: "credit_notes",
    safeOmit: ["customer_name", "customer_tin", "customer_address", "customer_email", "customer_tel"],
    autoGen: { field: "credit_note_no", prefix: "CN-", padding: 5 },
    withAudit: false
});
