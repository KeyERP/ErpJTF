const BaseModel = require("../master/_shared/base.model");

module.exports = new BaseModel("srm2_requests", {
    table: "srm2_requests",
    safeOmit: [],
    autoGen: { field: "request_number", prefix: "SR-", padding: 6 },
    withAudit: true
});
