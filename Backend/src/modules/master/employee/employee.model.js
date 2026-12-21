const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("employee", {
    table: "employees",
    autoGen: { field: "employee_reg_no", prefix: "EMP-", padding: 4 }
});
