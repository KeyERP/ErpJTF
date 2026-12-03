const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("plantRegistration", {
    table: "plants",
    autoGen: { field: "plant_number", prefix: "PLT-", padding: 4 }
});
