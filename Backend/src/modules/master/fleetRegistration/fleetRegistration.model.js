const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("fleetRegistration", {
    table: "fleets",
    autoGen: { field: "fleet_number", prefix: "FLT-", padding: 4 }
});
