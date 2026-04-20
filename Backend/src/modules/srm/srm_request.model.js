const BaseModel = require("../master/_shared/base.model");

module.exports = new BaseModel("srm_supply_requests", {
    table: "srm_supply_requests",
    safeOmit: [],
    autoGen: { field: "request_number", prefix: "SRM-", padding: 6 },
    withAudit: true
});
