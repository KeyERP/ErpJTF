const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("taxCreation", {
    table: "tax_creations",
    autoGen: { field: "tax_code", prefix: "TAX-", padding: 4 }
});
