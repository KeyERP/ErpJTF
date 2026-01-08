const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("section", {
    table: "sections",
    autoGen: { field: "section_number", prefix: "SEC-", padding: 4 }
});
