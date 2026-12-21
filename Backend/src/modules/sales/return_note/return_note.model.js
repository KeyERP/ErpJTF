const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("return_notes", {
    table: "return_notes",
    safeOmit: ["customer_name", "customer_tin", "customer_address", "customer_email", "customer_tel", "dispatch_note_number", "warehouse_name", "warehouse_location"],
    autoGen: { field: "rn_number", prefix: "RN-", padding: 6 }
});
