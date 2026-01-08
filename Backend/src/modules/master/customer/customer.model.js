const BaseModel = require("../_shared/base.model");

module.exports = new BaseModel("customer", {
  table: "customers",
  autoGen: { field: "customer_code", prefix: "CUS-", padding: 4 }
});
