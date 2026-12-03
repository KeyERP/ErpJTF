const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("grn_item_serials", {
    table: "grn_item_serials",
    safeOmit: [],
    withAudit: false,
    withSoftDelete: false
});
