const { makeBaseController } = require("../../master/_shared/base.controller");
const SupplierPaymentsModel = require("./supplier_payments.model");

module.exports = makeBaseController(SupplierPaymentsModel);
