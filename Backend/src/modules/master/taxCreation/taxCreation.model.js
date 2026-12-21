const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("taxCreation", {
    table: "taxes",
    autoGen: { field: "tax_code", prefix: "TAX-", padding: 4 }
});
