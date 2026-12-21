const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_fgrns", {
    table: "production_fgrns",
    autoGen: { field: "fgrn_number", prefix: "FGRN-", padding: 4 },
    withSoftDelete: false,
    withAudit: true
});
