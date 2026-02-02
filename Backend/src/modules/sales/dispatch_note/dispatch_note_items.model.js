const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("dispatch_note_items", {
    table: "dispatch_note_items",
    safeOmit: ["item_name", "pending_qty"],
    withAudit: false
});
