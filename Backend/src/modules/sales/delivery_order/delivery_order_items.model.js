const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("delivery_order_items_detail", {
    table: "delivery_order_items_detail",
    safeOmit: ["pending_qty", "item_name", "balance_order_item_id", "invoice_item_id", "dispatch_note_item_id"],
    withAudit: false
});
