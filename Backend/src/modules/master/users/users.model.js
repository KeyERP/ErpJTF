const BaseModel = require("../_shared/base.model");

module.exports = new BaseModel("users", {
  table: "users",
  safeOmit: ["password", "remember_token"]
});

