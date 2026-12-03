const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("dispatch_notes", {
    table: "dispatch_notes",
    safeOmit: [],
    autoGen: { field: "dn_number", prefix: "DN-", padding: 6 }
});
