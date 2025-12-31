//const BaseModel = require("../_shared/base.model");
//module.exports = new BaseModel("department");

const BaseModel = require("../_shared/base.model");

module.exports = new BaseModel("departments", {
  table: "departments",
  safeOmit: ["password", "remember_token"]
});