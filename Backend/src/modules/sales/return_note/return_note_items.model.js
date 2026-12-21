const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("return_note_items", {
    table: "return_note_items",
    safeOmit: ["item_name", "dispatched_qty"],
    withAudit: false
});
