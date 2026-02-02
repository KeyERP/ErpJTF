const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("material_returns", {
    table: "material_returns",
    safeOmit: [],
    autoGen: { field: "return_number", prefix: "SLR-", padding: 6 },
    withAudit: false
});
