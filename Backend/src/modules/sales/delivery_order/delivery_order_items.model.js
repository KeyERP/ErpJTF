const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("delivery_order_items_detail", {
    table: "delivery_order_items_detail",
    safeOmit: ["pending_qty", "item_name"],
    withAudit: false
});
