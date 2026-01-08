const BaseModel = require("../_shared/base.model");
module.exports = new BaseModel("stockItem", {
    table: "stock_items",
    autoGen: { field: "stock_number", prefix: "STK-", padding: 4 }
});
