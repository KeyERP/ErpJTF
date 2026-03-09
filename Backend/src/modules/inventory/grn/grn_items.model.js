const BaseModel = require("../../master/_shared/base.model");

// Items usually don't need a standalone model file if they are just children, 
// but sticking to the pattern of having them if needed for direct queries.
// If existing pattern uses models for items, I'll do it.
module.exports = new BaseModel("grn_items", {
    table: "grn_items",
    safeOmit: [],
    withAudit: false,
    withSoftDelete: false
});
