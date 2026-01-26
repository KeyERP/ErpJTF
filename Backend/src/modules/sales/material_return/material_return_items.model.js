const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("material_return_items", {
    table: "material_return_items",
    safeOmit: ["item_name"],
    withAudit: false
});
