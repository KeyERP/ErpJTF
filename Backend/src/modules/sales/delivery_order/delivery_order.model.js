const BaseModel = require("../../master/_shared/base.model");

module.exports = new BaseModel("delivery_order", {
    table: "delivery_order",
    safeOmit: [],
    autoGen: { field: "do_number", prefix: "DO-", padding: 6 }
});
