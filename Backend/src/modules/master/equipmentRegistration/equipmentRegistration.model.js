const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("equipmentRegistration", {
    table: "equipments",
    autoGen: { field: "equipment_code", prefix: "EQP-", padding: 4 }
});
