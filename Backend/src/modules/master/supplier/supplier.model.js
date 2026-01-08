const BaseModel = require("../_shared/base.model");

module.exports = new BaseModel("suppliers", {
  table: "suppliers",
  safeOmit: [],
  autoGen: { field: "supplier_code", prefix: "SUP-", padding: 4 }
});
