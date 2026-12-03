const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("warehouse", {
    table: "warehouses",
    autoGen: { field: "warehouse_code", prefix: "WH-", padding: 4 }
});
