const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("production_damaged_goods", {
    table: "production_damaged_goods",
    autoGen: { field: "damage_number", prefix: "DMG-", padding: 5 },
    withSoftDelete: false,
    withAudit: true
});
