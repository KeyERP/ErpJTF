const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_job_orders", {
    table: "production_job_orders",
    autoGen: { field: "jo_number", prefix: "JO-", padding: 4 },
    withSoftDelete: true,
    withAudit: true
});
