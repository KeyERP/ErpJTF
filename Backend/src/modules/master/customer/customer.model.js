const BaseModel = require("../_shared/base.model");

module.exports = new BaseModel("customer", {
  table: "customers",
  // autoGen removed: Implementing custom IRD compliant invoice numbering (QQQQ_Month_Sequence) in controller
  // autoGen: { field: "customer_code", prefix: "CUS-", padding: 4 }

  // Note: 'tin_number' field is expected in the table for IRD compliance.
});
