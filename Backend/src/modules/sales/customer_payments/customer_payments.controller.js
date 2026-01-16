const { makeBaseController } = require("../../master/_shared/base.controller");
const CustomerPaymentsModel = require("./customer_payments.model");

module.exports = makeBaseController(CustomerPaymentsModel);
