const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("grn_item_batches", {
    table: "grn_item_batches",
    safeOmit: [],
    withAudit: false,
    withSoftDelete: false
});
